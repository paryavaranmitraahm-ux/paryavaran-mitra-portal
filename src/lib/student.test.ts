import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedDatabase } from './mockDb';
import { computeNotifications } from './notifications';
import { calculateScaledDimensions, validateWorkPhotoFile } from './imageCompression';
import {
  applyJoinAnnouncement,
  applyMarkNotificationsSeen,
  applyResubmitWorkLog,
  applySubmitProposal,
  applySubmitWorkLog,
} from './studentLogic';
import { DEMO_CREDENTIALS } from '../config/branding';

const samplePhoto = {
  fileId: 'test-photo-1',
  thumbnailUrl: 'data:image/jpeg;base64,AAA=',
  driveUrl: 'https://drive.google.com/drive/my-drive',
  starred: false,
  fileName: 'drive.jpg',
  compressedKb: 142,
};

test('computeNotifications detects unread announcements and pinned notice, then clears after markNotificationsSeen', () => {
  const db = createSeedDatabase();
  const aarav = db.volunteers.find((v) => v.email === DEMO_CREDENTIALS.approvedStudentEmail)!;

  const before = computeNotifications(aarav, db.announcements, db.pinnedNotice);
  assert.equal(before.hasUnreadNotice, true);
  assert.equal(before.unreadAnnouncementIds.length, 3); // ann-002, ann-003, ann-004 are after 2026-12-19
  assert.equal(before.totalUnreadCount, 4);

  const marked = applyMarkNotificationsSeen(db, aarav.email, '2026-12-23T12:00:00.000Z');
  assert.equal(marked.ok, true);

  const after = computeNotifications(aarav, db.announcements, db.pinnedNotice);
  assert.equal(after.hasUnreadNotice, false);
  assert.equal(after.unreadAnnouncementIds.length, 0);
  assert.equal(after.totalUnreadCount, 0);
});

test('joinAnnouncement blocks duplicates, enforces volunteer cap, and blocks pending accounts', () => {
  const db = createSeedDatabase();

  // Pending student blocked
  const pendingRes = applyJoinAnnouncement(db, 'ann-002', DEMO_CREDENTIALS.pendingStudentEmail);
  assert.equal(pendingRes.ok, false);

  // Full cap drive (ann-004 has maxVolunteers: 2 and 2 joined)
  const fullRes = applyJoinAnnouncement(db, 'ann-004', DEMO_CREDENTIALS.approvedStudentEmail);
  assert.equal(fullRes.ok, false);
  assert.equal(fullRes.error, 'This drive is already full.');

  // Valid join succeeds
  const joinRes = applyJoinAnnouncement(db, 'ann-002', DEMO_CREDENTIALS.approvedStudentEmail);
  assert.equal(joinRes.ok, true);

  // Duplicate join blocked
  const dupRes = applyJoinAnnouncement(db, 'ann-002', DEMO_CREDENTIALS.approvedStudentEmail);
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.error, 'You have already joined this drive.');
});

test('submitWorkLog enforces photoRequired, max 2 photos, and updates pendingHours', () => {
  const db = createSeedDatabase();
  const aaravEmail = DEMO_CREDENTIALS.approvedStudentEmail;

  // ann-001 requires photo -> 0 photos rejected
  const noPhotoRes = applySubmitWorkLog(
    db,
    {
      volunteerEmail: aaravEmail,
      announcementId: 'ann-001',
      proposalId: null,
      workTitle: 'Thaltej Lake Clean-Up',
      whatDidYouDo: 'Picked up plastic waste along the promenade.',
      howDidYouDoIt: 'Worked in a pair with tally sheets.',
      whereLocation: 'Thaltej Lake',
      workDate: '2026-12-28',
      workTime: '07:00 AM – 10:00 AM',
      claimedHours: 3,
      coVolunteers: ['Diya Trivedi'],
      peopleReached: 24,
      photos: [],
    },
    '2026-12-28T11:00:00.000Z',
  );
  assert.equal(noPhotoRes.ok, false);
  assert.match(noPhotoRes.error ?? '', /photo is required/i);

  // > 2 photos rejected
  const tooManyRes = applySubmitWorkLog(
    db,
    {
      volunteerEmail: aaravEmail,
      announcementId: 'ann-001',
      proposalId: null,
      workTitle: 'Thaltej Lake Clean-Up',
      whatDidYouDo: 'Picked up plastic waste along the promenade.',
      howDidYouDoIt: 'Worked in a pair with tally sheets.',
      whereLocation: 'Thaltej Lake',
      workDate: '2026-12-28',
      workTime: '07:00 AM – 10:00 AM',
      claimedHours: 3,
      coVolunteers: [],
      peopleReached: 10,
      photos: [samplePhoto, samplePhoto, samplePhoto],
    },
    '2026-12-28T11:00:00.000Z',
  );
  assert.equal(tooManyRes.ok, false);

  // Valid submission succeeds & updates pendingHours
  const okRes = applySubmitWorkLog(
    db,
    {
      volunteerEmail: aaravEmail,
      announcementId: 'ann-001',
      proposalId: null,
      workTitle: 'Thaltej Lake Clean-Up',
      whatDidYouDo: 'Picked up plastic waste along the northern bund.',
      howDidYouDoIt: 'Used tally sheets and segregated dry plastic.',
      whereLocation: 'Thaltej Lake',
      workDate: '2026-12-28',
      workTime: '07:00 AM – 10:00 AM',
      claimedHours: 3.5,
      coVolunteers: ['Diya Trivedi'],
      peopleReached: 28,
      photos: [samplePhoto],
    },
    '2026-12-28T11:00:00.000Z',
  );
  assert.equal(okRes.ok, true);
  assert.equal(okRes.data?.status, 'Pending');
  const aaravAfter = db.volunteers.find((v) => v.email === aaravEmail)!;
  assert.equal(aaravAfter.pendingHours, 3.5);
});

test('resubmitWorkLog resets Needs Revision submission to Pending and updates pendingHours', () => {
  const db = createSeedDatabase();
  const diyaEmail = 'diya.trivedi@ldce.ac.in';

  const res = applyResubmitWorkLog(
    db,
    'sub-003',
    {
      volunteerEmail: diyaEmail,
      announcementId: 'ann-002',
      proposalId: null,
      workTitle: 'Hostel Wet-Waste Composting Check',
      whatDidYouDo: 'Inspected composting pits and added checklist poster.',
      howDidYouDoIt: 'Verified moisture ratio with mess staff.',
      whereLocation: 'LDCE Girls Hostel Block B',
      workDate: '2026-12-16',
      workTime: '05:00 PM – 07:00 PM',
      claimedHours: 2.5,
      coVolunteers: [],
      peopleReached: 20,
      photos: [samplePhoto],
    },
    '2026-12-23T11:00:00.000Z',
  );
  assert.equal(res.ok, true);
  assert.equal(res.data?.status, 'Pending');
  assert.equal(res.data?.adminNote, '');
  const diyaAfter = db.volunteers.find((v) => v.email === diyaEmail)!;
  assert.equal(diyaAfter.pendingHours, 2.5);
});

test('applySubmitProposal creates Pending proposal for approved volunteer', () => {
  const db = createSeedDatabase();
  const res = applySubmitProposal(
    db,
    {
      volunteerEmail: DEMO_CREDENTIALS.approvedStudentEmail,
      title: 'Solar Awareness Poster Walk',
      domain: 'Awareness & Environmental Education',
      description: 'Host a weekend campus briefing explaining rooftop net-metering guidelines.',
    },
    '2026-12-23T11:05:00.000Z',
  );
  assert.equal(res.ok, true);
  assert.equal(res.data?.status, 'Pending');
});

test('imageCompression helpers reject videos and scale large dimensions proportionally without upscaling', () => {
  assert.match(validateWorkPhotoFile({ type: 'video/mp4', name: 'clip.mp4' }) ?? '', /videos are not supported/i);
  assert.match(validateWorkPhotoFile({ type: 'application/pdf', name: 'doc.pdf' }) ?? '', /unsupported format/i);
  assert.equal(validateWorkPhotoFile({ type: 'image/jpeg', name: 'photo.jpg' }), null);

  assert.deepEqual(calculateScaledDimensions(2560, 1280, 1280), { width: 1280, height: 640 });
  assert.deepEqual(calculateScaledDimensions(800, 600, 1280), { width: 800, height: 600 });
});
