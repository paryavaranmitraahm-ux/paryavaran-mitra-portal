import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/lib/api';
import { ADMIN_PASSCODE, makeEnv } from './fakes.mjs';

const URL_ = 'https://script.google.com/macros/s/TEST/exec';
const store = new Map<string, string>();
(globalThis as any).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
};
const realFetch = globalThis.fetch;
let calls: { url: string; init: RequestInit; body: any }[] = [];

function mockFetch(reply: (body: any, n: number) => string) {
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    calls.push({ url, init, body });
    return new Response(reply(body, calls.length));
  }) as typeof fetch;
}
const session = { role: 'student' as const, email: 'a@b.co', displayName: 'A', token: 'tok-1', signedInAt: '' };

beforeEach(() => {
  store.clear();
  calls = [];
  api.setApiEnvForTesting({ VITE_APPS_SCRIPT_URL: URL_ });
});
afterEach(() => {
  globalThis.fetch = realFetch;
  api.setApiEnvForTesting(null);
});

test('isLiveBackendMode follows the URL and the mock override', () => {
  assert.equal(api.isLiveBackendMode(), true);
  api.setApiEnvForTesting({ VITE_APPS_SCRIPT_URL: '  ' });
  assert.equal(api.isLiveBackendMode(), false);
  api.setApiEnvForTesting({ VITE_APPS_SCRIPT_URL: URL_, VITE_USE_MOCK_API: 'true' });
  assert.equal(api.isLiveBackendMode(), false);
  api.setApiEnvForTesting({ VITE_APPS_SCRIPT_URL: URL_, VITE_USE_MOCK_API: 'false' });
  assert.equal(api.isLiveBackendMode(), true);
});

test('sends a CORS-safe POST and forwards the session token', async () => {
  api.saveSession(session);
  mockFetch(() => '{"ok":true,"data":{}}');
  await api.joinAnnouncement('ann-001', 'a@b.co');
  const [{ url, init, body }] = calls;
  assert.equal(url, URL_);
  assert.equal(init.method, 'POST');
  assert.equal(init.redirect, 'follow');
  assert.deepEqual(init.headers, { 'Content-Type': 'text/plain;charset=utf-8' });
  assert.deepEqual(body, {
    action: 'joinAnnouncement',
    token: 'tok-1',
    payload: { announcementId: 'ann-001', volunteerEmail: 'a@b.co' },
  });
});

test('structured errors pass through; only AUTH clears the session', async () => {
  api.saveSession(session);
  mockFetch(() => '{"ok":false,"error":"Nope","code":"NOT_APPROVED"}');
  assert.deepEqual(await api.getStudentBootstrap('a@b.co'), { ok: false, error: 'Nope', code: 'NOT_APPROVED' });
  assert.ok(api.loadSession());
  mockFetch(() => '{"ok":false,"error":"Expired","code":"AUTH"}');
  await api.getStudentBootstrap('a@b.co');
  assert.equal(api.loadSession(), null);
});

test('a rejected session notifies the app once, and only for the current session', async () => {
  let expired = 0;
  const stop = api.onSessionExpired(() => void (expired += 1));
  api.saveSession(session);
  mockFetch(() => '{"ok":false,"error":"Expired","code":"AUTH"}');
  await api.getAdminBootstrap();
  assert.equal(expired, 1);
  assert.equal(api.loadSession(), null);

  // The user signs in again while an old request is still in flight.
  api.saveSession(session);
  globalThis.fetch = (async () => {
    api.saveSession({ ...session, token: 'tok-2' });
    return new Response('{"ok":false,"error":"Expired","code":"AUTH"}');
  }) as typeof fetch;
  await api.getAdminBootstrap();
  assert.equal(expired, 1);
  assert.equal(api.loadSession()?.token, 'tok-2');
  stop();
});

test('non-JSON replies: reads retry once, writes are never repeated', async () => {
  mockFetch(() => '<html>quota</html>');
  const read = await api.getAdminBootstrap();
  assert.equal(read.ok, false);
  assert.equal(calls.length, 2);
  calls = [];
  const write = await api.updatePinnedNotice('Hello all');
  assert.match(write.error!, /Could not confirm/);
  assert.equal(calls.length, 1);
  calls = [];
  assert.match((await api.loginAdmin('12345678')).error!, /Could not reach the server/);
  assert.equal(calls.length, 1, 'a login is not auto-retried: each try uses up an attempt');
});

test('BUSY is retried because nothing was written', async () => {
  mockFetch((_b, n) => (n === 1 ? '{"ok":false,"error":"Busy","code":"BUSY"}' : '{"ok":true,"data":{}}'));
  assert.equal((await api.updatePinnedNotice('Hello all')).ok, true);
  assert.equal(calls.length, 2);
});

test('end to end: every api.ts method is accepted by gas/Code.gs', async () => {
  const env = makeEnv() as any;
  env.setup();
  mockFetch(() => '');
  globalThis.fetch = (async (_u: string, init: RequestInit) => {
    calls.push({ url: _u, init, body: JSON.parse(init.body as string) });
    return new Response(env.ctx.doPost({ postData: { contents: init.body } }).t);
  }) as typeof fetch;

  const ok = async <T>(p: Promise<{ ok: boolean; data?: T; error?: string }>): Promise<T> => {
    const r = await p;
    assert.equal(r.ok, true, r.error);
    return r.data as T;
  };
  const email = 'a@b.co';
  const reg = await ok(api.registerStudent({
    fullName: 'Asha Rao', email, gender: 'Female', phone: '9825012345', emergencyContactName: 'Mum',
    emergencyContactPhone: '9825012346', cityArea: 'Thaltej', college: 'LDCE', collegeRollNumber: '42',
    courseYear: 'BE 2', skillsInterests: ['Trees'], pin: '0042', confirmPin: '0042',
  }));
  const studentSession = reg.session;
  // The placeholder left by setupPortal() never signs in, and the client keeps the error code.
  const refused = await api.loginAdmin('2026');
  assert.equal(refused.code, 'ADMIN_PASSCODE_UNCONFIGURED');
  assert.match(refused.error!, /minimum 8 characters/);
  env.configureAdmin();
  const adminSession = (await ok(api.loginAdmin(ADMIN_PASSCODE))).session;
  const asAdmin = () => api.saveSession(adminSession);
  const asStudent = () => api.saveSession(studentSession);

  asAdmin();
  const group = await ok(api.createGroup({ name: 'Core', defaultTargetHours: 40, description: '' }));
  await ok(api.updateVolunteerStatus(email, { status: 'Approved' }));
  await ok(api.updateGroup(group.id, { name: 'Core', defaultTargetHours: 45, description: '' }, { applyToNonCustomMembers: true }));
  await ok(api.assignVolunteersToGroup(group.id, [email]));
  await ok(api.updateVolunteerTargetHours(email, { targetHours: 50, customTarget: true }));
  const drive = { title: 'Lake drive', date: '2027-01-02', time: '7 AM', location: 'Lake', description: 'Clean the lake', expectedHours: 3, maxVolunteers: null, photoRequired: true };
  const ann = await ok(api.createAnnouncement(drive));
  await ok(api.updateAnnouncement(ann.id, drive));
  await ok(api.updatePinnedNotice('Hello all'));

  asStudent();
  await ok(api.getStudentProfileByEmail(email));
  await ok(api.markNotificationsSeen(email));
  await ok(api.joinAnnouncement(ann.id, email));
  const jpeg = 'data:image/jpeg;base64,' + Buffer.from([255, 216, 255, 224, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).toString('base64');
  const work = {
    volunteerEmail: email, announcementId: ann.id, proposalId: null, workTitle: 'Cleanup',
    whatDidYouDo: 'Cleaned shore', howDidYouDoIt: 'By hand', whereLocation: 'Lake', workDate: '2027-01-02',
    workTime: '7 AM', claimedHours: 3, coVolunteers: [], peopleReached: 5,
    photos: [{ fileId: 'local-1', thumbnailUrl: jpeg, driveUrl: '', starred: false, fileName: 'a.jpg', compressedKb: 1 }],
  };
  const sub = await ok(api.submitWorkLog(work));
  const proposal = await ok(api.submitProposal({ volunteerEmail: email, title: 'Walks', domain: 'Other', description: 'Monthly nature walks' }));

  asAdmin();
  await ok(api.toggleStarPhoto(sub.id, 0));
  await ok(api.reviewSubmission(sub.id, { decision: 'Needs Revision', adminNote: 'Add detail' }));
  await ok(api.reviewProposal(proposal.id, { decision: 'Approved' }));
  await ok(api.toggleAnnouncementStatus(ann.id, 'Closed'));

  asStudent();
  const saved = (await ok(api.getStudentBootstrap(email))).submissions[0].photos;
  await ok(api.resubmitWorkLog(sub.id, { ...work, photos: saved }));

  asAdmin();
  await ok(api.deleteGroup(group.id));
  await ok(api.resetVolunteerPin(email));
  await ok(api.getAdminBootstrap());
  await api.logout();
  assert.ok((await ok(api.loginAdmin(ADMIN_PASSCODE))).session.token);

  // loginStudent needs the temporary PIN, so cover its wrong-PIN path here.
  assert.equal((await api.loginStudent(email, 'abcd')).ok, false);

  const routed = new Set(calls.map((c) => c.body.action));
  const exported = Object.keys(api).filter(
    (k) => !['saveSession', 'loadSession', 'logout', 'resetDemoDatabase', 'setMockDriveLowStorage', 'isLiveBackendMode', 'setApiEnvForTesting', 'onSessionExpired'].includes(k),
  );
  assert.deepEqual([...routed].sort(), exported.sort());
});
