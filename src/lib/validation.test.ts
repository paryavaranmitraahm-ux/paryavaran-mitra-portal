import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeEmail,
  isValidEmail,
  normalizeIndianPhone,
  isValidIndianMobile,
  isValidPin,
  generateNextVolunteerId,
  mergeCustomSkill,
  validateRegistrationPayload,
  validateStudentLogin,
} from './validation';

test('normalizeEmail trims and lowercases email addresses', () => {
  assert.equal(normalizeEmail('  Aarav.Patel@GujaratUni.EDU.IN '), 'aarav.patel@gujaratuni.edu.in');
});

test('isValidEmail accepts valid emails and rejects malformed ones', () => {
  assert.equal(isValidEmail('student@college.edu.in'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidEmail('missing@domain'), false);
});

test('Indian mobile validation handles +91 prefix and spaces', () => {
  assert.equal(normalizeIndianPhone('+91 98250-12345'), '9825012345');
  assert.equal(isValidIndianMobile('+91 98250 12345'), true);
  assert.equal(isValidIndianMobile('09714839280'), true);
  assert.equal(isValidIndianMobile('5123456789'), false);
  assert.equal(isValidIndianMobile('982501234'), false);
});

test('isValidPin strictly enforces 4 numeric digits', () => {
  assert.equal(isValidPin('2026'), true);
  assert.equal(isValidPin('0042'), true);
  assert.equal(isValidPin('123'), false);
  assert.equal(isValidPin('12ab'), false);
  assert.equal(isValidPin('12345'), false);
});

test('generateNextVolunteerId increments max numeric PM-XXXX ID', () => {
  assert.equal(generateNextVolunteerId([]), 'PM-0001');
  assert.equal(
    generateNextVolunteerId([{ volunteerId: 'PM-0001' }, { volunteerId: 'PM-0005' }]),
    'PM-0006',
  );
  assert.equal(
    generateNextVolunteerId([{ volunteerId: 'PM-0009' }, { volunteerId: 'PM-0010' }]),
    'PM-0011',
  );
});

test('mergeCustomSkill prevents duplicates case-insensitively', () => {
  const initial = ['GIS & Environmental Mapping'];
  assert.deepEqual(mergeCustomSkill(initial, '  gis & environmental mapping '), initial);
  assert.deepEqual(mergeCustomSkill(initial, 'Bird Watching'), [
    'GIS & Environmental Mapping',
    'Bird Watching',
  ]);
});

test('validateRegistrationPayload catches empty inputs, matching emergency phone, and mismatched PINs', () => {
  const emptyErrors = validateRegistrationPayload({
    fullName: '',
    email: '',
    gender: '',
    phone: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    cityArea: '',
    college: '',
    collegeRollNumber: '',
    courseYear: '',
    skillsInterests: [],
    pin: '',
    confirmPin: '',
  });
  assert.ok(emptyErrors.fullName);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.gender);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.skillsInterests);
  assert.ok(emptyErrors.pin);

  const mismatchErrors = validateRegistrationPayload({
    fullName: 'Riya Desai',
    email: 'riya@ldce.ac.in',
    gender: 'Female',
    phone: '9825011223',
    emergencyContactName: 'Parent',
    emergencyContactPhone: '9825011223',
    cityArea: 'Navrangpura, Ahmedabad',
    college: 'LD College of Engineering',
    collegeRollNumber: '23ENV041',
    courseYear: 'B.E. Environmental, 2nd Year',
    skillsInterests: ['Water Conservation & Lake Audits'],
    pin: '1234',
    confirmPin: '4321',
    proposalTitle: 'Only a title',
    proposalDescription: '',
  });
  assert.ok(mismatchErrors.emergencyContactPhone);
  assert.ok(mismatchErrors.confirmPin);
  assert.ok(mismatchErrors.proposalDescription);
});

test('validateStudentLogin requires valid email and 4-digit PIN', () => {
  assert.deepEqual(validateStudentLogin('aarav@uni.edu.in', '1234'), {});
  const errs = validateStudentLogin('invalid', '12');
  assert.ok(errs.email);
  assert.ok(errs.pin);
});
