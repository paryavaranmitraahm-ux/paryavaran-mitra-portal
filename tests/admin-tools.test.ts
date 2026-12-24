import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approvalPayload,
  bulkApprove,
  bulkDraft,
  draftForGroup,
  initialApprovalDraft,
  targetHoursProblem,
  volunteersToCsv,
} from '../src/lib/adminTools';
import { createSeedDatabase } from '../src/lib/mockDb';
import type { Volunteer, VolunteerStatusUpdatePayload } from '../src/types/portal';

const db = createSeedDatabase();
const groups = db.groups;
const student = (patch: Partial<Volunteer> = {}): Volunteer => ({
  ...db.volunteers[0],
  groupId: null,
  targetHours: 30,
  customTarget: null,
  ...patch,
});

test('a pending registration starts with No Group Assigned even when groups exist', () => {
  assert.ok(groups.length > 0);
  const draft = initialApprovalDraft(student());
  assert.deepEqual(draft, { groupId: '', targetHours: '30', customEdited: false });
  assert.deepEqual(approvalPayload(draft, 'Approved'), {
    status: 'Approved',
    groupId: null,
    targetHours: 30,
    customTarget: false,
  });
});

test('a group or personal target set while Pending is kept', () => {
  const grouped = student({ groupId: groups[1].id, targetHours: 15, customTarget: 15 });
  for (const draft of [initialApprovalDraft(grouped), bulkDraft(grouped, groups, '', '')]) {
    assert.deepEqual(approvalPayload(draft, 'Approved'), {
      status: 'Approved',
      groupId: groups[1].id,
      targetHours: 15,
      customTarget: true,
    });
  }
  // Moving them to another group keeps the personal target; choosing none removes the group.
  assert.equal(bulkDraft(grouped, groups, groups[0].id, '').targetHours, '15');
  assert.equal(draftForGroup(grouped, groups, '').groupId, '');
});

test('choosing a group fills its hours, and going back to none restores the default', () => {
  const chosen = draftForGroup(student(), groups, groups[0].id);
  assert.equal(chosen.targetHours, String(groups[0].defaultTargetHours));
  assert.deepEqual(draftForGroup(student(), groups, ''), initialApprovalDraft(student()));
});

test('batch choices: blank hours follow the group, typed hours are an override', () => {
  assert.equal(bulkDraft(student(), groups, groups[0].id, '').customEdited, false);
  const typed = bulkDraft(student(), groups, groups[0].id, ' 0 ');
  assert.equal(typed.customEdited, true);
  assert.equal(approvalPayload(typed, 'Approved').targetHours, 0);
  for (const ok of ['', '0', '42.5', '500']) assert.equal(targetHoursProblem(ok), null);
  for (const bad of ['-1', '501', 'abc']) assert.ok(targetHoursProblem(bad));
});

const three = ['a', 'b', 'c'].map((n) => student({ email: `${n}@x.in`, fullName: n }));
const payload = (): VolunteerStatusUpdatePayload => ({ status: 'Approved' });

test('bulk approval runs one at a time, reports progress and survives one failure', async () => {
  const progress: string[] = [];
  let running = 0;
  const result = await bulkApprove(
    three,
    payload,
    async (email) => {
      assert.equal((running += 1), 1);
      await new Promise((r) => setTimeout(r, 1));
      running -= 1;
      if (email === 'b@x.in') throw new Error('offline');
      return { ok: true, data: three[0] };
    },
    (i, n) => progress.push(`${i}/${n}`),
  );
  assert.deepEqual(progress, ['1/3', '2/3', '3/3']);
  assert.equal(result.approved, 2);
  assert.deepEqual(result.failed.map((f) => f.name), ['b']);
});

test('bulk approval stops when the session ends', async () => {
  let calls = 0;
  const result = await bulkApprove(
    three,
    payload,
    async () => ((calls += 1), { ok: false, error: 'Expired', code: 'AUTH' }),
    () => {},
  );
  assert.equal(calls, 1);
  assert.equal(result.notAttempted, 2);
});

test('CSV has the requested columns, escapes quotes and neutralises formulas', () => {
  const csv = volunteersToCsv(
    [
      student({
        fullName: '=HYPERLINK("https://example.invalid","x")',
        college: 'A, "B" College',
        collegeRollNumber: '+12',
        courseYear: '  @cmd',
        approvedHours: 2.5,
      }),
    ],
    groups,
  );
  const [header, row] = csv.trimEnd().split('\r\n');
  assert.equal(
    header,
    '"Volunteer ID","Full Name","Email","Phone","College","Roll Number","Course/Year","Group","Verified Approved Hours","Target Hours","Status"',
  );
  assert.ok(row.includes('"\'=HYPERLINK(""https://example.invalid"",""x"")"'));
  assert.ok(row.includes('"A, ""B"" College"'));
  assert.ok(row.includes('"\'+12"') && row.includes('"\'  @cmd"'));
  assert.ok(row.includes('"Unassigned","2.5","30"'));
});
