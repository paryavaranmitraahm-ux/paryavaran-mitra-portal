import test from 'node:test';
import assert from 'node:assert/strict';
import { formatHours, hoursUnit } from '../src/lib/formatHours';
import { approvalFeedback, STILL_PENDING_MESSAGE } from '../src/lib/sessionGuard';
import { createSeedDatabase } from '../src/lib/mockDb';

test('only exactly one hour is singular', () => {
  assert.equal(formatHours(1), '1 hr');
  for (const n of [0, 0.5, 1.5, 2, 21]) assert.equal(formatHours(n), `${n} hrs`);
  assert.equal(hoursUnit(1), 'hr');
});

test('Check Approval Status explains a still-pending or failed check', () => {
  const volunteer = createSeedDatabase().volunteers[0];
  const valid = (accountStatus: 'Pending' | 'Approved' | 'Rejected') => ({
    kind: 'valid' as const,
    volunteer: { ...volunteer, accountStatus },
  });
  assert.equal(approvalFeedback(valid('Pending')), STILL_PENDING_MESSAGE);
  assert.match(STILL_PENDING_MESSAGE, /^Still pending — Ma'am hasn't approved your account yet\./);
  assert.match(approvalFeedback({ kind: 'retry' })!, /Could not check/);
  for (const check of [valid('Approved'), valid('Rejected'), { kind: 'signed-out' as const }]) {
    assert.equal(approvalFeedback(check), null);
  }
});
