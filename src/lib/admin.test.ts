import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAssignVolunteersToGroup,
  applyCreateAnnouncement,
  applyCreateGroup,
  applyDeleteGroup,
  applyResetVolunteerPin,
  applyReviewProposal,
  applyReviewSubmission,
  applySetMockDriveLowStorage,
  applyToggleStarPhoto,
  applyUpdateGroup,
  applyUpdatePinnedNotice,
  applyUpdateVolunteerStatus,
  applyUpdateVolunteerTargetHours,
  computeDriveStorageStats,
} from './adminLogic.ts';
import { createSeedDatabase } from './mockDb.ts';

test('Orientation-Day approval assigns group default hours or custom override and unlocks account', () => {
  const db = createSeedDatabase();

  // Default group hours applied when customTarget is false
  const res1 = applyUpdateVolunteerStatus(db, 'meera.joshi@nirmauni.ac.in', {
    status: 'Approved',
    groupId: 'grp-green-catalyst',
    customTarget: false,
  });
  assert.equal(res1.ok, true);
  assert.equal(res1.data?.accountStatus, 'Approved');
  assert.equal(res1.data?.targetHours, 60);
  assert.equal(res1.data?.customTarget, null);

  // Custom override respected when customTarget is true (including 0 = no fixed target)
  const res2 = applyUpdateVolunteerStatus(db, 'vraj.solanki@glsuni.ac.in', {
    status: 'Approved',
    groupId: 'grp-eco-orientation',
    targetHours: 45,
    customTarget: true,
  });
  assert.equal(res2.ok, true);
  assert.equal(res2.data?.targetHours, 45);
  assert.equal(res2.data?.customTarget, 45);
});

test('reviewSubmission handles Approved (as-is & adjusted hours) and requires note for Needs Revision', () => {
  const db = createSeedDatabase();
  const rohanBefore = db.volunteers.find((v) => v.email === 'rohan.desai@stxaviers.edu.in')!;
  const initialApproved = rohanBefore.approvedHours;

  // Needs Revision without note must fail
  const badRev = applyReviewSubmission(db, 'sub-002', {
    decision: 'Needs Revision',
    adminNote: '   ',
  });
  assert.equal(badRev.ok, false);

  // Approve sub-002 (claimed 3 hrs) with adjusted 2.5 hrs
  const okApprove = applyReviewSubmission(db, 'sub-002', {
    decision: 'Approved',
    approvedHours: 2.5,
    adminNote: 'Verified 2.5 hours of tagging session.',
  });
  assert.equal(okApprove.ok, true);
  assert.equal(okApprove.data?.approvedHours, 2.5);
  assert.equal(rohanBefore.approvedHours, initialApproved + 2.5);
  assert.equal(rohanBefore.pendingHours, 0);

  // Moving back to Needs Revision with note subtracts previously approved hours
  const okRev = applyReviewSubmission(db, 'sub-002', {
    decision: 'Needs Revision',
    adminNote: 'Please upload clearer close-up of the bamboo tag.',
  });
  assert.equal(okRev.ok, true);
  assert.equal(okRev.data?.approvedHours, 0);
  assert.equal(rohanBefore.approvedHours, initialApproved);
});

test('toggleStarPhoto flips starred boolean on target photo', () => {
  const db = createSeedDatabase();
  const sub = db.submissions.find((s) => s.id === 'sub-002')!;
  assert.equal(sub.photos[0].starred, false);

  const r1 = applyToggleStarPhoto(db, 'sub-002', 0);
  assert.equal(r1.ok, true);
  assert.equal(sub.photos[0].starred, true);

  const r2 = applyToggleStarPhoto(db, 'sub-002', 0);
  assert.equal(r2.ok, true);
  assert.equal(sub.photos[0].starred, false);
});

test('group create, bulk target update respects customTarget overrides, member assignment & safe delete', () => {
  const db = createSeedDatabase();

  // Rohan has customTarget: 40 inside grp-eco-orientation; Diya has customTarget: null
  const updateRes = applyUpdateGroup(
    db,
    'grp-eco-orientation',
    {
      name: 'Community Eco-Volunteers',
      defaultTargetHours: 35,
      description: 'Updated civic track',
    },
    { applyToNonCustomMembers: true },
  );
  assert.equal(updateRes.ok, true);
  const diya = db.volunteers.find((v) => v.email === 'diya.trivedi@ldce.ac.in')!;
  const rohan = db.volunteers.find((v) => v.email === 'rohan.desai@stxaviers.edu.in')!;
  assert.equal(diya.targetHours, 35);
  assert.equal(rohan.targetHours, 30); // custom override preserved (customTarget: 40 stays intact)
  assert.equal(rohan.customTarget, 40);

  // Create new group & assign Meera
  const created = applyCreateGroup(db, {
    name: 'Nirma Campus Chapter',
    defaultTargetHours: 50,
    description: 'College sustainability club',
  });
  assert.equal(created.ok, true);
  const gid = created.data!.id;

  const assigned = applyAssignVolunteersToGroup(db, gid, ['meera.joshi@nirmauni.ac.in']);
  assert.equal(assigned.ok, true);
  const meera = db.volunteers.find((v) => v.email === 'meera.joshi@nirmauni.ac.in')!;
  assert.equal(meera.groupId, gid);
  assert.equal(meera.targetHours, 50);

  // Resetting Rohan override back to group default
  const resetRes = applyUpdateVolunteerTargetHours(db, rohan.email, {
    groupId: 'grp-eco-orientation',
    targetHours: 35,
    customTarget: false,
  });
  assert.equal(resetRes.ok, true);
  assert.equal(rohan.customTarget, null);
  assert.equal(rohan.targetHours, 35);

  // Deleting group safely unassigns member without deleting volunteer
  const delRes = applyDeleteGroup(db, gid);
  assert.equal(delRes.ok, true);
  assert.equal(meera.groupId, null);
  assert.ok(db.volunteers.some((v) => v.email === meera.email));
});

test('resetVolunteerPin generates valid 4-digit PIN and updates pinByEmail', () => {
  const db = createSeedDatabase();
  const res = applyResetVolunteerPin(db, 'aarav.patel@gujaratuni.edu.in');
  assert.equal(res.ok, true);
  assert.match(res.data!.temporaryPin, /^\d{4}$/);
  assert.equal(db.pinByEmail['aarav.patel@gujaratuni.edu.in'], res.data!.temporaryPin);
});

test('announcement, proposal review, pinned notice & Drive < 5 GB low storage alert', () => {
  const db = createSeedDatabase();

  const ann = applyCreateAnnouncement(
    db,
    {
      title: 'Sabarmati Zero-Waste Booth',
      date: '2027-02-05',
      time: '08:00 AM – 11:00 AM',
      location: 'Riverfront Event Park',
      description: 'Host reusable bottle refill booth during morning marathon.',
      expectedHours: null,
      maxVolunteers: 10,
      photoRequired: true,
    },
    '2026-12-23T12:00:00.000Z',
  );
  assert.equal(ann.ok, true);
  assert.equal(ann.data?.expectedHours, 0);
  assert.equal(ann.data?.maxVolunteers, 10);
  assert.equal(ann.data?.photoRequired, true);

  const prop = applyReviewProposal(db, 'prop-002', {
    decision: 'Approved',
    adminComment: 'Great idea for Saturday mornings.',
  });
  assert.equal(prop.ok, true);
  assert.equal(prop.data?.status, 'Approved');

  const notice = applyUpdatePinnedNotice(db, 'Bring steel water bottles this Sunday.', '2026-12-23T12:30:00.000Z');
  assert.equal(notice.ok, true);
  assert.equal(db.pinnedNotice.updatedAt, '2026-12-23T12:30:00.000Z');

  // Low storage check (< 5 GB remaining)
  const low = applySetMockDriveLowStorage(db, true);
  assert.equal(low.ok, true);
  assert.equal(low.data?.lowStorageAlert, true);
  assert.ok(low.data!.remainingBytes < 5_000_000_000);

  const healthy = computeDriveStorageStats(4_200_000_000, 15_000_000_000);
  assert.equal(healthy.lowStorageAlert, false);
});
