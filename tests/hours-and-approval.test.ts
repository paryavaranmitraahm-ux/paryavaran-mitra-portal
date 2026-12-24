import test from 'node:test';
import assert from 'node:assert/strict';
import { formatHours, hoursUnit } from '../src/lib/formatHours';
import { saveSession } from '../src/lib/api';
import { approvalFeedback, isStillSignedIn, STILL_PENDING_MESSAGE } from '../src/lib/sessionGuard';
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

test('a late approval reply is ignored once the student has signed out', () => {
  const store = new Map<string, string>();
  Object.assign(globalThis, {
    window: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    },
  });
  const email = 'a@x.in';
  saveSession({ role: 'student', email, token: 't', displayName: 'A', signedInAt: '2026-12-25T00:00:00Z' });
  assert.equal(isStillSignedIn(email), true);
  assert.equal(isStillSignedIn('b@x.in'), false);
  saveSession(null);
  assert.equal(isStillSignedIn(email), false);
});
