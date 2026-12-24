import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/lib/api';
import { checkSavedStudent, markReadOrReport } from '../src/lib/sessionGuard';

const store = new Map<string, string>();
(globalThis as any).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
};
const realFetch = globalThis.fetch;
const session = { role: 'student' as const, email: 'a@b.co', displayName: 'A', token: 'tok', signedInAt: '' };
const reply = (text: string) => {
  globalThis.fetch = (async () => new Response(text)) as typeof fetch;
};
const offline = () => {
  globalThis.fetch = (async () => {
    throw new TypeError('Failed to fetch');
  }) as typeof fetch;
};

beforeEach(() => {
  store.clear();
  api.setApiEnvForTesting({ VITE_APPS_SCRIPT_URL: 'https://example.invalid/exec' });
  api.saveSession(session);
});
afterEach(() => {
  globalThis.fetch = realFetch;
  api.setApiEnvForTesting(null);
});

test('network errors, timeouts, BUSY and server faults keep the session', async () => {
  const failures = [
    offline,
    () => reply('<html>quota</html>'),
    () => reply('{"ok":false,"error":"Server error","code":"SERVER"}'),
    () => reply('{"ok":false,"error":"Busy","code":"BUSY"}'),
  ];
  for (const fail of failures) {
    fail();
    assert.deepEqual(await checkSavedStudent('a@b.co'), { kind: 'retry' });
    assert.deepEqual(api.loadSession(), session);
  }
});

test('only an explicit auth failure signs the student out', async () => {
  for (const code of ['AUTH', 'FORBIDDEN']) {
    reply(JSON.stringify({ ok: false, error: 'No', code }));
    assert.deepEqual(await checkSavedStudent('a@b.co'), { kind: 'signed-out' });
  }
});

test('a successful check returns the volunteer', async () => {
  reply('{"ok":true,"data":{"email":"a@b.co"}}');
  assert.deepEqual(await checkSavedStudent('a@b.co'), { kind: 'valid', volunteer: { email: 'a@b.co' } });
});

test('a missing account in mock mode also signs out', async () => {
  api.setApiEnvForTesting({});
  assert.deepEqual(await checkSavedStudent('nobody@x.co'), { kind: 'signed-out' });
});

test('mark as read: failure shows the error and leaves unread state alone', async () => {
  const toasts: string[] = [];
  let refreshed = 0;
  const refresh = async () => void (refreshed += 1);
  reply('{"ok":false,"error":"Please try again."}');
  await markReadOrReport('a@b.co', refresh, (m) => toasts.push(m));
  assert.equal(refreshed, 0);
  assert.deepEqual(toasts, ['Please try again.']);

  offline();
  await markReadOrReport('a@b.co', refresh, (m) => toasts.push(m));
  assert.equal(refreshed, 0);
  assert.match(toasts[1], /Could not confirm/);

  reply('{"ok":true,"data":{}}');
  await markReadOrReport('a@b.co', refresh, (m) => toasts.push(m));
  assert.equal(refreshed, 1);
  assert.equal(toasts[2], 'All updates marked as read.');
});
