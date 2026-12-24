/**
 * Paryavaran Mitra Portal API (Google Apps Script web app).
 *
 * Request : POST text/plain {"action", "token", "payload"}
 * Response: {"ok", "data"?, "error"?, "code"?}
 *
 * Business rules and error strings mirror src/lib/studentLogic.ts,
 * src/lib/adminLogic.ts and src/lib/validation.ts. Shapes mirror
 * src/types/portal.ts. See docs/ARCHITECTURE_AND_API.md.
 *
 * Functions ending in "_" are private to the script. No Google service is
 * called at load time.
 */

const SERVICE_NAME_ = 'Paryavaran Mitra Portal API';
const ADMIN_EMAIL_ = 'paryavaranmitra@yahoo.com';
const ADMIN_DISPLAY_NAME_ = "Admin (Ma'am)";

/** Placeholder written by setupPortal(). It is public, so it can never sign anyone in. */
const PLACEHOLDER_ADMIN_PASSCODE_ = '2026';
const MIN_ADMIN_PASSCODE_CHARS_ = 8;

const LOCK_WAIT_MS_ = 15000;
const TOKEN_TTL_MS_ = 7 * 24 * 60 * 60 * 1000;
const MAX_BODY_CHARS_ = 2000000;
const MAX_CELL_CHARS_ = 49000;
const LOW_STORAGE_BYTES_ = 5 * 1024 * 1024 * 1024;

const MAX_PHOTOS_ = 2;
const MAX_PHOTO_BYTES_ = 600 * 1024;
const PHOTO_EXTENSIONS_ = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const GENDERS_ = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
const ACCOUNT_STATUSES_ = ['Pending', 'Approved', 'Rejected'];
const SUBMISSION_STATUSES_ = ['Pending', 'Approved', 'Needs Revision'];
const PROPOSAL_STATUSES_ = ['Pending', 'Approved', 'Rejected'];
const ANNOUNCEMENT_STATUSES_ = ['Open', 'Closed'];

/** Attempts allowed per window. CacheService caps a window at 6 hours. */
const THROTTLES_ = {
  student: [{ max: 5, seconds: 900 }, { max: 15, seconds: 21600 }],
  admin: [{ max: 10, seconds: 900 }],
  register: [{ max: 500, seconds: 3600 }],
};

/**
 * Sheet tabs. Each column is [header, type]; the first column named in `key`
 * must be non-empty for a row to count. Columns are located by header text, so
 * they may be reordered and extra columns are left alone.
 */
const SCHEMA_ = {
  Volunteers: {
    key: 'email',
    columns: [
      ['volunteerId', 'text'],
      ['email', 'email'],
      ['fullName', 'text'],
      ['gender', 'text'],
      ['phone', 'text'],
      ['emergencyContactName', 'text'],
      ['emergencyContactPhone', 'text'],
      ['cityArea', 'text'],
      ['college', 'text'],
      ['collegeRollNumber', 'text'],
      ['courseYear', 'text'],
      ['skillsInterests', 'json'],
      ['initialProposalTitle', 'text'],
      ['initialProposalDescription', 'text'],
      ['accountStatus', 'text'],
      ['groupId', 'text'],
      ['targetHours', 'number'],
      ['customTarget', 'nullableNumber'],
      ['approvedHours', 'number'],
      ['pendingHours', 'number'],
      ['lastSeenAt', 'text'],
      ['createdAt', 'text'],
      ['pinHash', 'text'],
      ['pinSalt', 'text'],
      ['tokenVersion', 'text'],
    ],
  },
  Groups: {
    key: 'id',
    columns: [
      ['id', 'text'],
      ['name', 'text'],
      ['defaultTargetHours', 'number'],
      ['description', 'text'],
    ],
  },
  Announcements: {
    key: 'id',
    columns: [
      ['id', 'text'],
      ['title', 'text'],
      ['date', 'date'],
      ['time', 'text'],
      ['location', 'text'],
      ['description', 'text'],
      ['expectedHours', 'number'],
      ['maxVolunteers', 'nullableNumber'],
      ['photoRequired', 'boolean'],
      ['status', 'text'],
      ['createdAt', 'text'],
    ],
  },
  Signups: {
    key: 'signupId',
    columns: [
      ['signupId', 'text'],
      ['announcementId', 'text'],
      ['volunteerEmail', 'email'],
      ['volunteerName', 'text'],
      ['joinedAt', 'text'],
    ],
  },
  Submissions: {
    key: 'id',
    columns: [
      ['id', 'text'],
      ['volunteerEmail', 'email'],
      ['volunteerName', 'text'],
      ['announcementId', 'text'],
      ['proposalId', 'text'],
      ['workTitle', 'text'],
      ['whatDidYouDo', 'text'],
      ['howDidYouDoIt', 'text'],
      ['whereLocation', 'text'],
      ['workDate', 'date'],
      ['workTime', 'text'],
      ['claimedHours', 'number'],
      ['approvedHours', 'number'],
      ['coVolunteers', 'json'],
      ['peopleReached', 'number'],
      ['photos', 'json'],
      ['status', 'text'],
      ['adminNote', 'text'],
      ['submittedAt', 'text'],
    ],
  },
  Proposals: {
    key: 'id',
    columns: [
      ['id', 'text'],
      ['volunteerEmail', 'email'],
      ['volunteerName', 'text'],
      ['title', 'text'],
      ['domain', 'text'],
      ['description', 'text'],
      ['status', 'text'],
      ['adminComment', 'text'],
      ['createdAt', 'text'],
    ],
  },
  Notices: {
    key: 'message',
    columns: [
      ['noticeId', 'text'],
      ['message', 'text'],
      ['updatedAt', 'text'],
    ],
  },
  Settings: {
    key: 'key',
    columns: [
      ['key', 'text'],
      ['value', 'text'],
      ['description', 'text'],
    ],
  },
};

const GATE_BOOTSTRAP_ = 'Account is awaiting Orientation-Day approval.';
const GATE_JOIN_ = 'Your account must be approved before joining drives.';
const GATE_WORK_ = 'Only approved volunteers can submit work logs.';
const GATE_PROPOSAL_ = 'Only approved volunteers can submit proposals.';

/**
 * access: public | student | admin
 * gate  : error shown to a student who is not Approved (omit = any status)
 * write : run the whole action inside the script lock
 */
const ROUTES_ = {
  loginStudent: { access: 'public', handler: loginStudent_ },
  registerStudent: { access: 'public', write: true, handler: registerStudent_ },
  loginAdmin: { access: 'public', handler: loginAdmin_ },

  getStudentProfileByEmail: { access: 'student', handler: getStudentProfile_ },
  getStudentBootstrap: { access: 'student', gate: GATE_BOOTSTRAP_, handler: getStudentBootstrap_ },
  markNotificationsSeen: {
    access: 'student', gate: GATE_BOOTSTRAP_, write: true, handler: markNotificationsSeen_,
  },
  joinAnnouncement: { access: 'student', gate: GATE_JOIN_, write: true, handler: joinAnnouncement_ },
  submitWorkLog: { access: 'student', gate: GATE_WORK_, write: true, handler: submitWorkLog_ },
  resubmitWorkLog: { access: 'student', gate: GATE_WORK_, write: true, handler: resubmitWorkLog_ },
  submitProposal: { access: 'student', gate: GATE_PROPOSAL_, write: true, handler: submitProposal_ },

  getAdminBootstrap: { access: 'admin', handler: getAdminBootstrap_ },
  updateVolunteerStatus: { access: 'admin', write: true, handler: updateVolunteerStatus_ },
  reviewSubmission: { access: 'admin', write: true, handler: reviewSubmission_ },
  toggleStarPhoto: { access: 'admin', write: true, handler: toggleStarPhoto_ },
  reviewProposal: { access: 'admin', write: true, handler: reviewProposal_ },
  createAnnouncement: { access: 'admin', write: true, handler: createAnnouncement_ },
  updateAnnouncement: { access: 'admin', write: true, handler: updateAnnouncement_ },
  toggleAnnouncementStatus: { access: 'admin', write: true, handler: toggleAnnouncementStatus_ },
  createGroup: { access: 'admin', write: true, handler: createGroup_ },
  updateGroup: { access: 'admin', write: true, handler: updateGroup_ },
  deleteGroup: { access: 'admin', write: true, handler: deleteGroup_ },
  assignVolunteersToGroup: { access: 'admin', write: true, handler: assignVolunteersToGroup_ },
  updateVolunteerTargetHours: { access: 'admin', write: true, handler: updateVolunteerTargetHours_ },
  resetVolunteerPin: { access: 'admin', write: true, handler: resetVolunteerPin_ },
  updatePinnedNotice: { access: 'admin', write: true, handler: updatePinnedNotice_ },
};

/* --------------------------------------------------------------------------
 * Entry points
 * -------------------------------------------------------------------------- */

function doGet() {
  return jsonResponse_({ ok: true, service: SERVICE_NAME_ });
}

function doPost(e) {
  let action = '';
  try {
    const request = parseRequest_(e);
    action = request.action;
    return jsonResponse_({ ok: true, data: dispatch_(request) });
  } catch (err) {
    if (err && err.isApiError) {
      const body = { ok: false, error: err.message };
      if (err.code) body.code = err.code;
      return jsonResponse_(body);
    }
    // Log the action and technical error only: never the payload (PINs, personal data).
    Logger.log('Action "' + String(action).slice(0, 60) + '" failed: ' + ((err && err.stack) || err));
    return jsonResponse_({
      ok: false,
      error: 'Something went wrong on the server. Please try again.',
      code: 'SERVER',
    });
  }
}

function parseRequest_(e) {
  const raw = e && e.postData && typeof e.postData.contents === 'string' ? e.postData.contents : '';
  if (!raw) fail_('Empty request.', 'BAD_REQUEST');
  if (raw.length > MAX_BODY_CHARS_) {
    fail_('This request is too large. Please use smaller photos.', 'BAD_REQUEST');
  }
  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    fail_('Malformed request.', 'BAD_REQUEST');
  }
  if (!isObject_(parsed)) fail_('Malformed request.', 'BAD_REQUEST');
  return {
    action: typeof parsed.action === 'string' ? parsed.action : '',
    token: typeof parsed.token === 'string' ? parsed.token : '',
    payload: isObject_(parsed.payload) ? parsed.payload : {},
  };
}

function dispatch_(request) {
  if (!Object.prototype.hasOwnProperty.call(ROUTES_, request.action)) {
    fail_('Unknown action.', 'BAD_REQUEST');
  }
  const route = ROUTES_[request.action];

  // Signature, expiry and role are checked before taking the lock or opening the Sheet.
  const claims = route.access === 'public' ? null : verifyToken_(request.token);
  if (claims && claims.role !== route.access) {
    fail_('You do not have permission to perform this action.', 'FORBIDDEN');
  }

  const run = function () {
    const ctx = { db: openDb_(), volunteer: null };
    if (route.access === 'student') {
      // Status and token version are read live, inside the lock for writes.
      ctx.volunteer = requireStudent_(ctx.db, claims);
      if (route.gate && accountStatus_(ctx.volunteer) !== 'Approved') {
        fail_(route.gate, 'NOT_APPROVED');
      }
    }
    return route.handler(ctx, request.payload);
  };
  return route.write ? withScriptLock_(run) : run();
}

function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_WAIT_MS_);
  } catch (err) {
    // Nothing has been written yet, so the caller may safely retry.
    fail_('The portal is busy right now. Please try again in a moment.', 'BUSY');
  }
  try {
    return fn();
  } finally {
    try {
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
  }
}

function jsonResponse_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/** Aborts the action with a message that is safe to show in the UI. */
function fail_(message, code) {
  const err = new Error(message);
  err.isApiError = true;
  err.code = code || '';
  throw err;
}

/* --------------------------------------------------------------------------
 * Secrets, hashing and session tokens
 * -------------------------------------------------------------------------- */

function requiredProperty_(name) {
  const value = PropertiesService.getScriptProperties().getProperty(name);
  if (!value || !String(value).trim()) {
    fail_('The portal backend is not set up yet. Please run setupPortal() in Apps Script.', 'CONFIG');
  }
  return String(value);
}

function toHex_(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += ((bytes[i] & 0xff) + 0x100).toString(16).slice(1);
  }
  return out;
}

function sha256Hex_(text) {
  return toHex_(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)
  );
}

function hmacHex_(text) {
  return toHex_(
    Utilities.computeHmacSha256Signature(
      text, requiredProperty_('HMAC_SECRET'), Utilities.Charset.UTF_8
    )
  );
}

function randomHex_() {
  return Utilities.getUuid().replace(/-/g, '');
}

/**
 * Salt is unique per student. The pepper stays in Script Properties, so a leaked
 * or exported copy of the Sheet is not enough to brute-force 4-digit PINs.
 */
function hashPin_(pin, salt) {
  return sha256Hex_(salt + ':' + pin + ':' + requiredProperty_('PIN_PEPPER'));
}

function newPinFields_(pin) {
  const salt = randomHex_();
  // A new tokenVersion signs out every session issued before this PIN was set.
  return { pinHash: hashPin_(pin, salt), pinSalt: salt, tokenVersion: randomHex_().slice(0, 12) };
}

function constantTimeEquals_(a, b) {
  const x = String(a);
  const y = String(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < x.length; i += 1) {
    diff |= x.charCodeAt(i) ^ (y.charCodeAt(i % (y.length || 1)) || 0);
  }
  return diff === 0;
}

/**
 * The configured admin passcode, or '' while it is missing, still the public
 * placeholder, or too short. Callers must refuse admin access on ''. It is
 * cleaned exactly like the typed passcode, so padding does not count as length.
 */
function adminPasscode_() {
  const passcode = text_(PropertiesService.getScriptProperties().getProperty('ADMIN_PASSCODE'));
  const usable =
    passcode !== PLACEHOLDER_ADMIN_PASSCODE_ && passcode.length >= MIN_ADMIN_PASSCODE_CHARS_;
  return usable ? passcode : '';
}

/** Changing ADMIN_PASSCODE changes this value and so ends all admin sessions. */
function adminTokenVersion_(passcode) {
  return hmacHex_('admin-session:' + passcode).slice(0, 16);
}

function issueToken_(role, email, version) {
  const claims = { email: email, role: role, exp: Date.now() + TOKEN_TTL_MS_, v: version };
  const body = Utilities.base64EncodeWebSafe(JSON.stringify(claims), Utilities.Charset.UTF_8);
  return body + '.' + hmacHex_('session:' + body);
}

function authFail_() {
  fail_('Your session has expired. Please sign in again.', 'AUTH');
}

function verifyToken_(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) authFail_();
  if (!constantTimeEquals_(hmacHex_('session:' + parts[0]), parts[1])) authFail_();

  let claims = null;
  try {
    claims = JSON.parse(
      Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8')
    );
  } catch (err) {
    authFail_();
  }
  if (!isObject_(claims) || typeof claims.email !== 'string' || typeof claims.exp !== 'number') {
    authFail_();
  }
  if (claims.exp <= Date.now()) authFail_();
  if (claims.role === 'admin') {
    // An unconfigured passcode also ends sessions issued earlier.
    const passcode = adminPasscode_();
    if (!passcode || !constantTimeEquals_(adminTokenVersion_(passcode), claims.v)) authFail_();
  } else if (claims.role !== 'student') {
    authFail_();
  }
  return claims;
}

function requireStudent_(db, claims) {
  const volunteer = findVolunteer_(db, claims.email);
  if (!volunteer) fail_('Volunteer account not found.', 'AUTH');
  if (!volunteer.tokenVersion || !constantTimeEquals_(volunteer.tokenVersion, claims.v)) authFail_();
  return volunteer;
}

/** Identity always comes from the token; a conflicting payload email is refused. */
function assertOwnEmail_(ctx, payloadEmail, message) {
  const claimed = normalizeEmail_(payloadEmail);
  if (claimed && claimed !== ctx.volunteer.email) {
    fail_(message || 'You can only access your own volunteer account.', 'FORBIDDEN');
  }
}

/* --------------------------------------------------------------------------
 * Attempt throttling
 * -------------------------------------------------------------------------- */

function throttleKey_(kind, identity) {
  return 'throttle:' + kind + ':' + sha256Hex_(String(identity || 'all'));
}

/**
 * Counts one attempt, or fails if a window is exhausted. Must run inside the
 * script lock: counting before checking the PIN stops parallel guesses.
 */
function consumeAttempt_(kind, identity, messageFor) {
  const cache = CacheService.getScriptCache();
  const key = throttleKey_(kind, identity);
  const now = Date.now();
  const states = THROTTLES_[kind].map(function (rule, index) {
    let state = null;
    try {
      state = JSON.parse(cache.get(key + ':' + index) || 'null');
    } catch (err) {
      state = null;
    }
    if (!state || !(state.resetAt > now)) state = { n: 0, resetAt: now + rule.seconds * 1000 };
    return state;
  });

  let blockedUntil = 0;
  states.forEach(function (state, index) {
    if (state.n >= THROTTLES_[kind][index].max) blockedUntil = Math.max(blockedUntil, state.resetAt);
  });
  if (blockedUntil) {
    const minutes = Math.max(1, Math.ceil((blockedUntil - now) / 60000));
    fail_(messageFor(minutes + (minutes === 1 ? ' minute' : ' minutes')), 'RATE_LIMITED');
  }

  states.forEach(function (state, index) {
    state.n += 1;
    const ttl = Math.min(21600, Math.max(1, Math.ceil((state.resetAt - now) / 1000)));
    cache.put(key + ':' + index, JSON.stringify(state), ttl);
  });
}

function clearAttempts_(kind, identity) {
  const cache = CacheService.getScriptCache();
  const key = throttleKey_(kind, identity);
  THROTTLES_[kind].forEach(function (rule, index) {
    cache.remove(key + ':' + index);
  });
}

/* --------------------------------------------------------------------------
 * Sheet access layer
 * -------------------------------------------------------------------------- */

function openSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  return active || SpreadsheetApp.openById(requiredProperty_('SPREADSHEET_ID'));
}

/** Loads each tab at most once per request. */
function openDb_() {
  const tables = {};
  let spreadsheet = null;
  const db = {
    spreadsheet: function () {
      if (!spreadsheet) spreadsheet = openSpreadsheet_();
      return spreadsheet;
    },
    table: function (name) {
      if (!tables[name]) tables[name] = readTable_(db.spreadsheet(), name);
      return tables[name];
    },
  };
  return db;
}

function readTable_(spreadsheet, name) {
  const schema = SCHEMA_[name];
  const sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    fail_('The "' + name + '" tab is missing. Please run setupPortal() in Apps Script.', 'CONFIG');
  }
  const values = sheet.getDataRange().getValues();
  const headers = (values[0] || []).map(function (h) { return String(h).trim(); });
  const columnIndex = {};
  schema.columns.forEach(function (column) {
    const index = headers.indexOf(column[0]);
    if (index === -1) {
      fail_(
        'Column "' + column[0] + '" is missing from the "' + name +
          '" tab. Please run setupPortal() in Apps Script.',
        'CONFIG'
      );
    }
    columnIndex[column[0]] = index;
  });

  const rows = [];
  for (let r = 1; r < values.length; r += 1) {
    const record = { _row: r + 1 };
    schema.columns.forEach(function (column) {
      record[column[0]] = decodeCell_(column[1], values[r][columnIndex[column[0]]], spreadsheet);
    });
    if (record[schema.key]) rows.push(record);
  }
  return { name: name, sheet: sheet, columnIndex: columnIndex, width: headers.length, rows: rows };
}

function isDateValue_(value) {
  return Object.prototype.toString.call(value) === '[object Date]';
}

function decodeCell_(type, value, spreadsheet) {
  if (type === 'number' || type === 'nullableNumber') {
    const empty = value === '' || value === null || value === undefined;
    const parsed = empty ? NaN : Number(value);
    if (Number.isFinite(parsed)) return parsed;
    return type === 'number' ? 0 : null;
  }
  if (type === 'boolean') {
    return value === true || String(value).trim().toLowerCase() === 'true';
  }
  if (isDateValue_(value)) {
    // Only happens if someone reformatted the column by hand.
    return type === 'date'
      ? Utilities.formatDate(value, spreadsheet.getSpreadsheetTimeZone(), 'yyyy-MM-dd')
      : value.toISOString();
  }
  let text = value === null || value === undefined ? '' : String(value);
  if (/^'['=+\-@\t\r]/.test(text)) text = text.slice(1);
  if (type === 'json') {
    try {
      const parsed = JSON.parse(text);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }
  return type === 'email' ? normalizeEmail_(text) : text;
}

/**
 * Text is written to plain-text cells, and anything that could start a formula
 * gets a leading apostrophe. decodeCell_ removes it if Sheets kept it.
 */
function encodeCell_(type, value) {
  if (type === 'number' || type === 'nullableNumber') {
    return typeof value === 'number' && Number.isFinite(value) ? value : '';
  }
  if (type === 'boolean') return value === true;
  let text;
  if (type === 'json') text = JSON.stringify(value || []);
  else text = value === null || value === undefined ? '' : String(value);
  if (text.length > MAX_CELL_CHARS_) fail_('This entry is too long to save. Please shorten it.');
  return /^['=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function cellFormat_(type) {
  return type === 'number' || type === 'nullableNumber' || type === 'boolean' ? 'General' : '@';
}

function appendRecord_(table, record) {
  const sheet = table.sheet;
  const row = sheet.getLastRow() + 1;
  if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);

  const values = [];
  const formats = [];
  for (let i = 0; i < table.width; i += 1) {
    values.push('');
    formats.push('General');
  }
  const stored = { _row: row };
  SCHEMA_[table.name].columns.forEach(function (column) {
    const value = record[column[0]] === undefined ? null : record[column[0]];
    const index = table.columnIndex[column[0]];
    stored[column[0]] = value;
    values[index] = encodeCell_(column[1], value);
    formats[index] = cellFormat_(column[1]);
  });
  sheet.getRange(row, 1, 1, table.width).setNumberFormats([formats]).setValues([values]);
  table.rows.push(stored);
  return stored;
}

/** Writes only the cells that changed, so manual edits elsewhere in the row survive. */
function patchRecord_(table, record, patch) {
  const writes = [];
  SCHEMA_[table.name].columns.forEach(function (column) {
    const field = column[0];
    if (!Object.prototype.hasOwnProperty.call(patch, field)) return;
    const next = encodeCell_(column[1], patch[field]);
    if (next !== encodeCell_(column[1], record[field])) {
      writes.push({ column: table.columnIndex[field] + 1, format: cellFormat_(column[1]), value: next });
    }
  });
  writes.forEach(function (write) {
    table.sheet
      .getRange(record._row, write.column)
      .setNumberFormat(write.format)
      .setValue(write.value);
  });
  Object.keys(patch).forEach(function (field) {
    record[field] = patch[field];
  });
  return record;
}

/** Next "<prefix><number>" id, one above the highest id found in any of the lists. */
function nextId_(prefix, digits, idLists) {
  const pattern = new RegExp('^' + prefix + '(\\d+)$');
  let max = 0;
  idLists.forEach(function (ids) {
    ids.forEach(function (id) {
      const match = pattern.exec(id || '');
      if (match) max = Math.max(max, Number.parseInt(match[1], 10));
    });
  });
  return prefix + String(max + 1).padStart(digits, '0');
}

function pluck_(rows, field) {
  return rows.map(function (row) { return row[field]; });
}

function findBy_(rows, field, value) {
  if (!value) return null;
  return rows.find(function (row) { return row[field] === value; }) || null;
}

function findVolunteer_(db, email) {
  return findBy_(db.table('Volunteers').rows, 'email', normalizeEmail_(email));
}

/* --------------------------------------------------------------------------
 * Response mappers (whitelists: private columns never leave the server)
 * -------------------------------------------------------------------------- */

/** An unrecognised, hand-typed status falls back to the most restrictive one. */
function enum_(value, allowed, fallback) {
  const wanted = String(value || '').trim().toLowerCase();
  return allowed.find(function (item) { return item.toLowerCase() === wanted; }) || fallback;
}

function accountStatus_(volunteer) {
  return enum_(volunteer.accountStatus, ACCOUNT_STATUSES_, 'Pending');
}

function submissionStatus_(submission) {
  return enum_(submission.status, SUBMISSION_STATUSES_, 'Pending');
}

function toVolunteer_(row) {
  return {
    volunteerId: row.volunteerId,
    email: row.email,
    fullName: row.fullName,
    gender: enum_(row.gender, GENDERS_, 'Prefer not to say'),
    phone: row.phone,
    emergencyContact: { name: row.emergencyContactName, phone: row.emergencyContactPhone },
    cityArea: row.cityArea,
    college: row.college,
    collegeRollNumber: row.collegeRollNumber,
    courseYear: row.courseYear,
    skillsInterests: row.skillsInterests,
    initialProposal: row.initialProposalTitle
      ? { title: row.initialProposalTitle, description: row.initialProposalDescription }
      : null,
    accountStatus: accountStatus_(row),
    groupId: row.groupId || null,
    targetHours: row.targetHours,
    customTarget: row.customTarget,
    approvedHours: row.approvedHours,
    pendingHours: row.pendingHours,
    lastSeenAt: row.lastSeenAt,
    createdAt: row.createdAt,
  };
}

function toGroup_(row) {
  return {
    id: row.id,
    name: row.name,
    defaultTargetHours: row.defaultTargetHours,
    description: row.description,
  };
}

function joinedEmailsFor_(db, announcementId) {
  const emails = [];
  db.table('Signups').rows.forEach(function (row) {
    if (
      row.announcementId === announcementId &&
      row.volunteerEmail &&
      emails.indexOf(row.volunteerEmail) === -1
    ) {
      emails.push(row.volunteerEmail);
    }
  });
  return emails;
}

/**
 * Pass viewerEmail for students: other volunteers' addresses are replaced by
 * placeholders, which keeps the spot count and the "have I joined" check working.
 */
function toAnnouncement_(row, joinedEmails, viewerEmail) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    time: row.time,
    location: row.location,
    description: row.description,
    expectedHours: row.expectedHours,
    maxVolunteers: row.maxVolunteers,
    joinedEmails: joinedEmails.map(function (email, index) {
      return !viewerEmail || email === viewerEmail ? email : 'hidden-volunteer-' + (index + 1);
    }),
    photoRequired: row.photoRequired,
    status: enum_(row.status, ANNOUNCEMENT_STATUSES_, 'Closed'),
    createdAt: row.createdAt,
  };
}

function thumbnailUrl_(fileId) {
  return 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w1000';
}

/**
 * A starred photo is displayed from its Keep_Forever_Highlights copy, so it
 * survives a clean-up of the Submissions folder. fileId stays the original.
 */
function toPhoto_(photo) {
  const starred = Boolean(photo.starred && photo.highlightFileId);
  const out = {
    fileId: photo.fileId,
    thumbnailUrl: thumbnailUrl_(starred ? photo.highlightFileId : photo.fileId),
    driveUrl: starred ? photo.highlightUrl || photo.driveUrl : photo.driveUrl,
    starred: starred,
  };
  if (photo.fileName) out.fileName = photo.fileName;
  if (photo.compressedKb) out.compressedKb = photo.compressedKb;
  return out;
}

function toSubmission_(row) {
  return {
    id: row.id,
    volunteerEmail: row.volunteerEmail,
    volunteerName: row.volunteerName,
    announcementId: row.announcementId || null,
    proposalId: row.proposalId || null,
    workTitle: row.workTitle,
    whatDidYouDo: row.whatDidYouDo,
    howDidYouDoIt: row.howDidYouDoIt,
    whereLocation: row.whereLocation,
    workDate: row.workDate,
    workTime: row.workTime,
    claimedHours: row.claimedHours,
    approvedHours: row.approvedHours,
    coVolunteers: row.coVolunteers,
    peopleReached: row.peopleReached,
    photos: row.photos.map(toPhoto_),
    status: submissionStatus_(row),
    adminNote: row.adminNote,
    submittedAt: row.submittedAt,
  };
}

function toProposal_(row) {
  return {
    id: row.id,
    volunteerEmail: row.volunteerEmail,
    volunteerName: row.volunteerName,
    title: row.title,
    domain: row.domain,
    description: row.description,
    status: enum_(row.status, PROPOSAL_STATUSES_, 'Pending'),
    adminComment: row.adminComment,
    createdAt: row.createdAt,
  };
}

function currentNotice_(db) {
  const rows = db.table('Notices').rows;
  const latest = rows[rows.length - 1];
  return latest
    ? { message: latest.message, updatedAt: latest.updatedAt }
    : { message: '', updatedAt: '' };
}

/** Newest first; rows with equal timestamps keep the later row first. */
function newestFirst_(rows, field) {
  return rows.slice().reverse().sort(function (a, b) {
    return String(b[field]).localeCompare(String(a[field]));
  });
}

/* --------------------------------------------------------------------------
 * Validation helpers (mirror src/lib/validation.ts)
 * -------------------------------------------------------------------------- */

function isObject_(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Untrusted value to trimmed string, without control characters. */
function text_(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
}

function normalizeEmail_(raw) {
  return text_(raw).toLowerCase();
}

function isValidEmail_(raw) {
  const email = normalizeEmail_(raw);
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function normalizeIndianPhone_(raw) {
  const digits = text_(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

function isValidIndianMobile_(raw) {
  return /^[6-9]\d{9}$/.test(normalizeIndianPhone_(raw));
}

function isValidPin_(pin) {
  return typeof pin === 'string' && /^\d{4}$/.test(pin);
}

function isIsoDate_(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function roundHours_(value) {
  return Math.round(value * 100) / 100;
}

function assertHours_(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 500) {
    fail_(label + ' must be a valid number between 0 and 500.');
  }
}

/** entries: [value, label, maxLength][] */
function assertLengths_(entries) {
  entries.forEach(function (entry) {
    if (entry[0].length > entry[2]) {
      fail_(entry[1] + ' is too long (maximum ' + entry[2] + ' characters).');
    }
  });
}

function textList_(value, maxItems, maxLength, label) {
  const items = (Array.isArray(value) ? value : []).map(text_).filter(Boolean);
  if (items.length > maxItems) fail_('Please list at most ' + maxItems + ' ' + label + '.');
  items.forEach(function (item) {
    if (item.length > maxLength) fail_('One of the ' + label + ' is too long.');
  });
  return items;
}

/* --------------------------------------------------------------------------
 * Public actions
 * -------------------------------------------------------------------------- */

function studentSession_(volunteer) {
  return {
    role: 'student',
    email: volunteer.email,
    displayName: volunteer.fullName,
    volunteerId: volunteer.volunteerId,
    accountStatus: accountStatus_(volunteer),
    token: issueToken_('student', volunteer.email, volunteer.tokenVersion),
    signedInAt: new Date().toISOString(),
  };
}

function loginStudent_(ctx, payload) {
  const email = normalizeEmail_(payload.email);
  const volunteer = findVolunteer_(ctx.db, email);
  if (!volunteer) {
    fail_('No volunteer account found for this email ID. Please register first.');
  }
  const wrongPin = "Incorrect 4-digit PIN. Forgot PIN? Contact Ma'am to reset it.";
  if (!isValidPin_(payload.pin)) fail_(wrongPin);

  withScriptLock_(function () {
    consumeAttempt_('student', email, function (wait) {
      return 'Too many incorrect PIN attempts. Please try again in ' + wait +
        ", or contact Ma'am to reset your PIN.";
    });
  });
  if (
    !volunteer.pinHash || !volunteer.pinSalt || !volunteer.tokenVersion ||
    !constantTimeEquals_(hashPin_(payload.pin, volunteer.pinSalt), volunteer.pinHash)
  ) {
    fail_(wrongPin);
  }
  clearAttempts_('student', email);
  return { session: studentSession_(volunteer), volunteer: toVolunteer_(volunteer) };
}

function validateRegistration_(payload) {
  const v = {
    fullName: text_(payload.fullName),
    email: normalizeEmail_(payload.email),
    gender: text_(payload.gender),
    phone: normalizeIndianPhone_(payload.phone),
    emergencyContactName: text_(payload.emergencyContactName),
    emergencyContactPhone: normalizeIndianPhone_(payload.emergencyContactPhone),
    cityArea: text_(payload.cityArea),
    college: text_(payload.college),
    collegeRollNumber: text_(payload.collegeRollNumber).toUpperCase(),
    courseYear: text_(payload.courseYear),
    proposalTitle: text_(payload.proposalTitle),
    proposalDescription: text_(payload.proposalDescription),
  };

  if (v.fullName.length < 2) fail_('Please enter your full name.');
  if (!v.email) fail_('Email ID is required as your permanent login ID.');
  if (!isValidEmail_(v.email)) fail_('Please enter a valid email address.');
  if (GENDERS_.indexOf(v.gender) === -1) fail_('Please select your gender.');
  if (!text_(payload.phone)) fail_('10-digit mobile number is required.');
  if (!isValidIndianMobile_(v.phone)) {
    fail_('Enter a valid 10-digit Indian mobile number (starting with 6–9).');
  }
  if (v.emergencyContactName.length < 2) fail_('Please enter an emergency contact name.');
  if (!text_(payload.emergencyContactPhone)) fail_('Emergency contact number is required.');
  if (!isValidIndianMobile_(v.emergencyContactPhone)) {
    fail_('Enter a valid 10-digit Indian mobile number.');
  }
  if (v.phone === v.emergencyContactPhone) fail_('Use a different number from your own mobile.');
  if (v.cityArea.length < 2) fail_('Please enter your city or Ahmedabad area.');
  if (v.college.length < 2) fail_('Please enter your college or institution name.');
  if (v.collegeRollNumber.length < 1) fail_('College roll number is required.');
  if (v.courseYear.length < 2) {
    fail_('Please enter your course and current year (e.g., B.Sc Env. Science, 2nd Year).');
  }
  v.skillsInterests = textList_(payload.skillsInterests, 40, 100, 'skills and interests');
  if (v.skillsInterests.length === 0) {
    fail_('Select at least one skill or environmental interest.');
  }
  if (!isValidPin_(payload.pin)) fail_('Enter a 4-digit numeric PIN.');
  if (!isValidPin_(payload.confirmPin)) fail_('Confirm your 4-digit PIN.');
  if (payload.pin !== payload.confirmPin) fail_('PINs do not match.');
  if (!v.proposalTitle && v.proposalDescription) {
    fail_('Add a short title for your optional proposal.');
  }
  if (v.proposalTitle && !v.proposalDescription) {
    fail_('Add a brief description for your optional proposal.');
  }
  assertLengths_([
    [v.fullName, 'Full name', 120],
    [v.emergencyContactName, 'Emergency contact name', 120],
    [v.cityArea, 'City / area', 160],
    [v.college, 'College name', 200],
    [v.collegeRollNumber, 'College roll number', 60],
    [v.courseYear, 'Course and year', 160],
    [v.proposalTitle, 'Proposal title', 200],
    [v.proposalDescription, 'Proposal description', 5000],
  ]);
  return v;
}

function registerStudent_(ctx, payload) {
  const v = validateRegistration_(payload);
  const volunteers = ctx.db.table('Volunteers');
  if (findVolunteer_(ctx.db, v.email)) {
    fail_('This email ID is already registered. Please sign in using Student Login.');
  }
  consumeAttempt_('register', '', function (wait) {
    return 'Registrations are very busy right now. Please try again in ' + wait + '.';
  });

  const now = new Date().toISOString();
  const pinFields = newPinFields_(payload.pin);
  const volunteer = appendRecord_(volunteers, {
    volunteerId: nextId_('PM-', 4, [pluck_(volunteers.rows, 'volunteerId')]),
    email: v.email,
    fullName: v.fullName,
    gender: v.gender,
    phone: v.phone,
    emergencyContactName: v.emergencyContactName,
    emergencyContactPhone: v.emergencyContactPhone,
    cityArea: v.cityArea,
    college: v.college,
    collegeRollNumber: v.collegeRollNumber,
    courseYear: v.courseYear,
    skillsInterests: v.skillsInterests,
    initialProposalTitle: v.proposalTitle,
    initialProposalDescription: v.proposalDescription,
    accountStatus: 'Pending',
    groupId: null,
    targetHours: 30,
    customTarget: null,
    approvedHours: 0,
    pendingHours: 0,
    lastSeenAt: now,
    createdAt: now,
    pinHash: pinFields.pinHash,
    pinSalt: pinFields.pinSalt,
    tokenVersion: pinFields.tokenVersion,
  });
  if (v.proposalTitle) {
    appendProposal_(ctx.db, volunteer, v.proposalTitle, 'General Volunteering', v.proposalDescription, now);
  }
  return { session: studentSession_(volunteer), volunteer: toVolunteer_(volunteer) };
}

function loginAdmin_(ctx, payload) {
  const expected = adminPasscode_();
  if (!expected) {
    // Checked before the typed passcode and the attempt counter: the reply is the
    // same for every guess, and early attempts cannot lock the owner out later.
    fail_(
      'Admin passcode has not been configured. Update ADMIN_PASSCODE in Apps Script Properties ' +
        '(minimum 8 characters) before signing in.',
      'ADMIN_PASSCODE_UNCONFIGURED'
    );
  }
  const given = text_(payload.passcode);
  withScriptLock_(function () {
    consumeAttempt_('admin', '', function (wait) {
      return 'Too many incorrect passcode attempts. Please try again in ' + wait + '.';
    });
  });
  // Comparing HMACs keeps the timing independent of the passcode and its length.
  if (!given || !constantTimeEquals_(hmacHex_('passcode:' + given), hmacHex_('passcode:' + expected))) {
    fail_('Incorrect admin passcode. Please try again.');
  }
  clearAttempts_('admin', '');
  return {
    session: {
      role: 'admin',
      email: ADMIN_EMAIL_,
      displayName: ADMIN_DISPLAY_NAME_,
      token: issueToken_('admin', ADMIN_EMAIL_, adminTokenVersion_(expected)),
      signedInAt: new Date().toISOString(),
    },
  };
}

/* --------------------------------------------------------------------------
 * Student actions
 * -------------------------------------------------------------------------- */

function pendingHoursFor_(db, email) {
  const total = db.table('Submissions').rows.reduce(function (sum, row) {
    return row.volunteerEmail === email && submissionStatus_(row) === 'Pending'
      ? sum + row.claimedHours
      : sum;
  }, 0);
  return roundHours_(total);
}

function getStudentProfile_(ctx, payload) {
  assertOwnEmail_(ctx, payload.email);
  return toVolunteer_(ctx.volunteer);
}

function getStudentBootstrap_(ctx, payload) {
  assertOwnEmail_(ctx, payload.email);
  const db = ctx.db;
  const email = ctx.volunteer.email;
  const isOwn = function (row) { return row.volunteerEmail === email; };

  const volunteer = toVolunteer_(ctx.volunteer);
  volunteer.pendingHours = pendingHoursFor_(db, email);
  const group = findBy_(db.table('Groups').rows, 'id', ctx.volunteer.groupId);
  return {
    volunteer: volunteer,
    group: group ? toGroup_(group) : null,
    pinnedNotice: currentNotice_(db),
    announcements: newestFirst_(db.table('Announcements').rows, 'createdAt').map(function (row) {
      return toAnnouncement_(row, joinedEmailsFor_(db, row.id), email);
    }),
    submissions: newestFirst_(db.table('Submissions').rows.filter(isOwn), 'submittedAt').map(toSubmission_),
    proposals: newestFirst_(db.table('Proposals').rows.filter(isOwn), 'createdAt').map(toProposal_),
  };
}

function markNotificationsSeen_(ctx, payload) {
  assertOwnEmail_(ctx, payload.email);
  patchRecord_(ctx.db.table('Volunteers'), ctx.volunteer, { lastSeenAt: new Date().toISOString() });
  return toVolunteer_(ctx.volunteer);
}

function joinAnnouncement_(ctx, payload) {
  assertOwnEmail_(ctx, payload.volunteerEmail);
  const db = ctx.db;
  const email = ctx.volunteer.email;
  const announcement = findBy_(db.table('Announcements').rows, 'id', text_(payload.announcementId));
  if (!announcement) fail_('Work announcement not found.');
  if (enum_(announcement.status, ANNOUNCEMENT_STATUSES_, 'Closed') !== 'Open') {
    fail_('This drive is closed for new sign-ups.');
  }
  const joined = joinedEmailsFor_(db, announcement.id);
  if (joined.indexOf(email) !== -1) fail_('You have already joined this drive.');
  if (announcement.maxVolunteers !== null && joined.length >= announcement.maxVolunteers) {
    fail_('This drive is already full.');
  }

  const signups = db.table('Signups');
  appendRecord_(signups, {
    signupId: nextId_('sgn-', 4, [pluck_(signups.rows, 'signupId')]),
    announcementId: announcement.id,
    volunteerEmail: email,
    volunteerName: ctx.volunteer.fullName,
    joinedAt: new Date().toISOString(),
  });
  return toAnnouncement_(announcement, joinedEmailsFor_(db, announcement.id), email);
}

/** Validates everything except photos and links; returns the cleaned row fields. */
function validateWork_(payload) {
  const v = {
    workTitle: text_(payload.workTitle),
    whatDidYouDo: text_(payload.whatDidYouDo),
    howDidYouDoIt: text_(payload.howDidYouDoIt),
    whereLocation: text_(payload.whereLocation),
    workDate: text_(payload.workDate),
    workTime: text_(payload.workTime),
  };
  if (!v.workTitle) fail_('Work title is required.');
  if (v.whatDidYouDo.length < 5) fail_('Please describe what you did.');
  if (v.howDidYouDoIt.length < 5) fail_('Please describe how you did it.');
  if (!v.whereLocation) fail_('Please specify the location of your work.');
  if (!isIsoDate_(v.workDate)) fail_('Please select the date of work.');
  if (!v.workTime) fail_('Please enter the time of work.');
  const hours = payload.claimedHours;
  if (typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0.5 || hours > 24) {
    fail_('Hours spent must be between 0.5 and 24.');
  }
  const reached = payload.peopleReached;
  if (typeof reached !== 'number' || !Number.isFinite(reached) || reached < 0) {
    fail_('People reached must be 0 or greater.');
  }
  assertLengths_([
    [v.workTitle, 'Work title', 200],
    [v.whatDidYouDo, 'What you did', 5000],
    [v.howDidYouDoIt, 'How you did it', 5000],
    [v.whereLocation, 'Location', 300],
    [v.workTime, 'Time of work', 100],
  ]);
  v.claimedHours = Math.round(hours * 10) / 10;
  v.peopleReached = Math.floor(reached);
  v.coVolunteers = textList_(payload.coVolunteers, 50, 120, 'co-volunteers');
  return v;
}

function assertRequiredPhoto_(announcement, photoCount) {
  if (announcement && announcement.photoRequired && photoCount === 0) {
    fail_('At least 1 photo is required for this drive.');
  }
}

function submitWorkLog_(ctx, payload) {
  assertOwnEmail_(ctx, payload.volunteerEmail);
  const db = ctx.db;
  const volunteer = ctx.volunteer;
  const fields = validateWork_(payload);
  const plan = planPhotos_(payload.photos, []);

  const announcementId = text_(payload.announcementId);
  if (announcementId) {
    const announcement = findBy_(db.table('Announcements').rows, 'id', announcementId);
    if (!announcement) fail_('Work announcement not found.');
    if (joinedEmailsFor_(db, announcementId).indexOf(volunteer.email) === -1) {
      fail_('Please join this drive before submitting a work log for it.');
    }
    assertRequiredPhoto_(announcement, plan.length);
  }
  const proposalId = text_(payload.proposalId);
  if (proposalId) {
    const proposal = findBy_(db.table('Proposals').rows, 'id', proposalId);
    if (
      !proposal || proposal.volunteerEmail !== volunteer.email ||
      enum_(proposal.status, PROPOSAL_STATUSES_, 'Pending') !== 'Approved'
    ) {
      fail_('You can only log work under your own approved proposal.');
    }
  }

  const submissions = db.table('Submissions');
  const id = nextId_('sub-', 3, [pluck_(submissions.rows, 'id')]);
  const row = savePhotosThen_(plan, volunteer.email, id, function (photos) {
    return appendRecord_(submissions, Object.assign({}, fields, {
      id: id,
      volunteerEmail: volunteer.email,
      volunteerName: volunteer.fullName,
      announcementId: announcementId,
      proposalId: proposalId,
      approvedHours: 0,
      photos: photos,
      status: 'Pending',
      adminNote: '',
      submittedAt: new Date().toISOString(),
    }));
  });
  syncPendingHours_(db, volunteer);
  return toSubmission_(row);
}

function resubmitWorkLog_(ctx, request) {
  const payload = isObject_(request.payload) ? request.payload : {};
  const notYours = 'You can only resubmit your own work log.';
  assertOwnEmail_(ctx, payload.volunteerEmail, notYours);
  const db = ctx.db;
  const volunteer = ctx.volunteer;
  const submissions = db.table('Submissions');
  const existing = findBy_(submissions.rows, 'id', text_(request.submissionId));
  if (!existing) fail_('Submission not found.');
  if (existing.volunteerEmail !== volunteer.email) fail_(notYours, 'FORBIDDEN');
  if (submissionStatus_(existing) !== 'Needs Revision') {
    fail_('Only submissions marked Needs Revision can be edited and resubmitted.');
  }

  const fields = validateWork_(payload);
  const previousPhotos = existing.photos;
  const plan = planPhotos_(payload.photos, previousPhotos);
  // The photo rule follows the drive stored on the submission, not the payload.
  assertRequiredPhoto_(
    findBy_(db.table('Announcements').rows, 'id', existing.announcementId), plan.length
  );

  savePhotosThen_(plan, volunteer.email, existing.id, function (photos) {
    return patchRecord_(submissions, existing, {
      whatDidYouDo: fields.whatDidYouDo,
      howDidYouDoIt: fields.howDidYouDoIt,
      whereLocation: fields.whereLocation,
      workDate: fields.workDate,
      workTime: fields.workTime,
      claimedHours: fields.claimedHours,
      coVolunteers: fields.coVolunteers,
      peopleReached: fields.peopleReached,
      photos: photos,
      status: 'Pending',
      adminNote: '',
      submittedAt: new Date().toISOString(),
    });
  });
  syncPendingHours_(db, volunteer);

  // Replaced originals go to the Drive bin; any Keep_Forever_Highlights copy stays.
  const keptIds = pluck_(existing.photos, 'fileId');
  previousPhotos.forEach(function (photo) {
    if (keptIds.indexOf(photo.fileId) === -1) trashFileQuietly_(photo.fileId);
  });
  return toSubmission_(existing);
}

function syncPendingHours_(db, volunteer) {
  patchRecord_(db.table('Volunteers'), volunteer, {
    pendingHours: pendingHoursFor_(db, volunteer.email),
  });
}

function appendProposal_(db, volunteer, title, domain, description, now) {
  const proposals = db.table('Proposals');
  return appendRecord_(proposals, {
    id: nextId_('prop-', 3, [
      pluck_(proposals.rows, 'id'), pluck_(db.table('Submissions').rows, 'proposalId'),
    ]),
    volunteerEmail: volunteer.email,
    volunteerName: volunteer.fullName,
    title: title,
    domain: domain,
    description: description,
    status: 'Pending',
    adminComment: '',
    createdAt: now,
  });
}

function submitProposal_(ctx, payload) {
  assertOwnEmail_(ctx, payload.volunteerEmail);
  const title = text_(payload.title);
  const domain = text_(payload.domain);
  const description = text_(payload.description);
  if (title.length < 3) fail_('Please enter a short proposal title (at least 3 characters).');
  if (!domain) fail_('Please select a thrust area / domain.');
  if (description.length < 10) fail_('Please describe your proposal in at least 10 characters.');
  assertLengths_([
    [title, 'Proposal title', 200],
    [domain, 'Thrust area / domain', 120],
    [description, 'Proposal description', 5000],
  ]);
  return toProposal_(
    appendProposal_(ctx.db, ctx.volunteer, title, domain, description, new Date().toISOString())
  );
}

/* --------------------------------------------------------------------------
 * Photos (Google Drive)
 * -------------------------------------------------------------------------- */

function portalFolder_(propertyName) {
  try {
    const folder = DriveApp.getFolderById(requiredProperty_(propertyName));
    if (!folder.isTrashed()) return folder;
  } catch (err) {
    if (err && err.isApiError) throw err;
  }
  return fail_('A portal Drive folder is missing. Please run setupPortal() in Apps Script.', 'CONFIG');
}

function findChildFolder_(parent, name) {
  const matches = parent.getFoldersByName(name);
  while (matches.hasNext()) {
    const folder = matches.next();
    if (!folder.isTrashed()) return folder;
  }
  return null;
}

function studentFolder_(email) {
  const root = portalFolder_('SUBMISSIONS_FOLDER_ID');
  const name = email.replace(/[^a-z0-9._@+-]/g, '_');
  return findChildFolder_(root, name) || root.createFolder(name);
}

function detectImageMime_(bytes) {
  const at = function (index) { return bytes[index] & 0xff; };
  const ascii = function (start, end) {
    let out = '';
    for (let i = start; i < end; i += 1) out += String.fromCharCode(at(i));
    return out;
  };
  if (bytes.length < 12) return '';
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg';
  if (at(0) === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return '';
}

function decodePhoto_(photo) {
  const dataUrl = photo.thumbnailUrl;
  const comma = dataUrl.indexOf(',');
  const header = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64$/i.exec(dataUrl.slice(0, Math.max(0, comma)));
  const declared = header ? header[1].toLowerCase().replace('image/jpg', 'image/jpeg') : '';
  if (declared.startsWith('video/')) fail_('Photos only — videos are not supported.');
  const unsupported = 'Unsupported format. Please choose a JPEG, PNG, or WebP photo.';
  if (!Object.prototype.hasOwnProperty.call(PHOTO_EXTENSIONS_, declared)) fail_(unsupported);

  const tooLarge = 'Each photo must be 600 KB or smaller. Please choose a smaller photo.';
  const base64 = dataUrl.slice(comma + 1);
  if (base64.length > Math.ceil(MAX_PHOTO_BYTES_ / 3) * 4) fail_(tooLarge);
  let bytes = null;
  try {
    bytes = Utilities.base64Decode(base64);
  } catch (err) {
    fail_('Could not read the attached photo. Please attach it again.');
  }
  if (bytes.length > MAX_PHOTO_BYTES_) fail_(tooLarge);
  // The file will be link-shared, so its content must really be the declared image type.
  if (detectImageMime_(bytes) !== declared) fail_(unsupported);

  const baseName = text_(photo.fileName)
    .replace(/\.[^.]*$/, '')
    .replace(/[\\/:*?"<>|\r\n\t]+/g, '_')
    .slice(0, 80);
  return {
    bytes: bytes,
    mimeType: declared,
    fileName: (baseName || 'field-photo') + '.' + PHOTO_EXTENSIONS_[declared],
  };
}

/**
 * Turns client photos into a list of { keep } (already stored on this
 * submission, matched by fileId) or { upload } entries. Client-supplied IDs,
 * URLs and starred flags are never stored. Nothing is written here.
 */
function planPhotos_(photos, storedPhotos) {
  const list = Array.isArray(photos) ? photos : [];
  if (list.length > MAX_PHOTOS_) {
    fail_('You can attach at most ' + MAX_PHOTOS_ + ' photos per submission.');
  }
  const keptIds = [];
  return list.map(function (photo) {
    const item = isObject_(photo) ? photo : {};
    if (typeof item.thumbnailUrl === 'string' && item.thumbnailUrl.startsWith('data:')) {
      return { upload: decodePhoto_(item) };
    }
    const stored = findBy_(storedPhotos, 'fileId', item.fileId);
    if (!stored || keptIds.indexOf(stored.fileId) !== -1) {
      fail_('An attached photo could not be verified. Please remove it and attach it again.');
    }
    keptIds.push(stored.fileId);
    return { keep: stored };
  });
}

/** Uploads the planned photos, then runs save(photos). Cleans up new files if anything fails. */
function savePhotosThen_(plan, email, submissionId, save) {
  const createdIds = [];
  try {
    const needsUpload = plan.some(function (entry) { return Boolean(entry.upload); });
    const folder = needsUpload ? studentFolder_(email) : null;
    const photos = plan.map(function (entry) {
      if (entry.keep) return entry.keep;
      const upload = entry.upload;
      const driveName = submissionId + '_' + Date.now() + '_' + upload.fileName;
      const file = folder.createFile(Utilities.newBlob(upload.bytes, upload.mimeType, driveName));
      createdIds.push(file.getId());
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return {
        fileId: file.getId(),
        driveUrl: file.getUrl(),
        starred: false,
        fileName: upload.fileName,
        compressedKb: Math.max(1, Math.round(upload.bytes.length / 1024)),
      };
    });
    const result = save(photos);
    SpreadsheetApp.flush();
    return result;
  } catch (err) {
    createdIds.forEach(trashFileQuietly_);
    throw err;
  }
}

function trashFileQuietly_(fileId) {
  if (!fileId) return;
  try {
    DriveApp.getFileById(fileId).setTrashed(true);
  } catch (err) {
    Logger.log('Could not move Drive file ' + fileId + ' to the bin: ' + err);
  }
}

function toggleStarPhoto_(ctx, payload) {
  const submissions = ctx.db.table('Submissions');
  const submission = findBy_(submissions.rows, 'id', text_(payload.submissionId));
  if (!submission) fail_('Work submission not found.');
  const index = payload.photoIndex;
  const photo = Number.isInteger(index) && index >= 0 ? submission.photos[index] : null;
  if (!photo) fail_('Photo not found on this submission.');

  const replaceWith = function (nextPhoto) {
    patchRecord_(submissions, submission, {
      photos: submission.photos.map(function (item, i) { return i === index ? nextPhoto : item; }),
    });
    SpreadsheetApp.flush();
  };

  if (photo.starred && photo.highlightFileId) {
    const copyId = photo.highlightFileId;
    const unstarred = Object.assign({}, photo, { starred: false });
    delete unstarred.highlightFileId;
    delete unstarred.highlightUrl;
    replaceWith(unstarred);
    if (copyId !== photo.fileId) trashFileQuietly_(copyId);
    return toSubmission_(submission);
  }

  const highlights = portalFolder_('HIGHLIGHTS_FOLDER_ID');
  const copyName = [submission.id, submission.volunteerName.replace(/[\\/:*?"<>|]+/g, '_'),
    photo.fileName || 'photo'].join('_');
  let copy = null;
  try {
    copy = DriveApp.getFileById(photo.fileId).makeCopy(copyName, highlights);
  } catch (err) {
    Logger.log('Could not copy Drive file ' + photo.fileId + ': ' + err);
    fail_('This photo could not be copied. It may have been deleted from Google Drive.');
  }
  try {
    copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    replaceWith(Object.assign({}, photo, {
      starred: true, highlightFileId: copy.getId(), highlightUrl: copy.getUrl(),
    }));
  } catch (err) {
    trashFileQuietly_(copy.getId());
    throw err;
  }
  return toSubmission_(submission);
}

/* --------------------------------------------------------------------------
 * Admin actions
 * -------------------------------------------------------------------------- */

function storageStats_(db) {
  const usedBytes = Math.max(0, Number(DriveApp.getStorageUsed()) || 0);
  const reportedLimit = Number(DriveApp.getStorageLimit()) || 0;
  // Accounts without a fixed quota report no positive limit; never alert for those.
  const limitBytes = reportedLimit > 0 ? reportedLimit : usedBytes + 100 * LOW_STORAGE_BYTES_;
  const remainingBytes = Math.max(0, limitBytes - usedBytes);
  return {
    usedBytes: usedBytes,
    limitBytes: limitBytes,
    remainingBytes: remainingBytes,
    lowStorageAlert: remainingBytes < LOW_STORAGE_BYTES_,
    sheetUrl: db.spreadsheet().getUrl(),
    submissionsFolderUrl: portalFolder_('SUBMISSIONS_FOLDER_ID').getUrl(),
    highlightsFolderUrl: portalFolder_('HIGHLIGHTS_FOLDER_ID').getUrl(),
  };
}

function getAdminBootstrap_(ctx) {
  const db = ctx.db;
  return {
    volunteers: db.table('Volunteers').rows
      .map(function (row) {
        const volunteer = toVolunteer_(row);
        volunteer.pendingHours = pendingHoursFor_(db, row.email);
        return volunteer;
      })
      .sort(function (a, b) { return a.volunteerId.localeCompare(b.volunteerId); }),
    groups: db.table('Groups').rows.map(toGroup_),
    announcements: newestFirst_(db.table('Announcements').rows, 'createdAt').map(function (row) {
      return toAnnouncement_(row, joinedEmailsFor_(db, row.id));
    }),
    submissions: newestFirst_(db.table('Submissions').rows, 'submittedAt').map(toSubmission_),
    proposals: newestFirst_(db.table('Proposals').rows, 'createdAt').map(toProposal_),
    pinnedNotice: currentNotice_(db),
    storageStats: storageStats_(db),
  };
}

function requireVolunteer_(db, email) {
  const volunteer = findVolunteer_(db, email);
  if (!volunteer) fail_('Volunteer account not found.');
  return volunteer;
}

/** undefined = keep the current group, null or "" = no group. */
function resolveGroupId_(db, requested, current, notFoundMessage) {
  if (requested === undefined) return current || null;
  if (requested === null || requested === '') return null;
  const group = findBy_(db.table('Groups').rows, 'id', text_(requested));
  if (!group) fail_(notFoundMessage);
  return group.id;
}

function updateVolunteerStatus_(ctx, request) {
  const payload = isObject_(request.payload) ? request.payload : {};
  const volunteer = requireVolunteer_(ctx.db, request.email);
  if (payload.status !== 'Approved' && payload.status !== 'Rejected') {
    fail_('Please choose Approved or Rejected.');
  }
  const patch = {
    accountStatus: payload.status,
    groupId: resolveGroupId_(
      ctx.db, payload.groupId, volunteer.groupId, 'Selected volunteer group was not found.'
    ),
  };

  if (payload.status === 'Approved') {
    const group = findBy_(ctx.db.table('Groups').rows, 'id', patch.groupId);
    if (payload.customTarget) {
      const hours = payload.targetHours === undefined ? volunteer.targetHours : payload.targetHours;
      assertHours_(hours, 'Target hours');
      patch.customTarget = roundHours_(hours);
      patch.targetHours = roundHours_(hours);
    } else if (group) {
      patch.customTarget = null;
      patch.targetHours = group.defaultTargetHours;
    } else if (payload.targetHours !== undefined) {
      assertHours_(payload.targetHours, 'Target hours');
      patch.customTarget = null;
      patch.targetHours = roundHours_(payload.targetHours);
    }
  }
  return toVolunteer_(patchRecord_(ctx.db.table('Volunteers'), volunteer, patch));
}

function reviewSubmission_(ctx, request) {
  const payload = isObject_(request.payload) ? request.payload : {};
  const db = ctx.db;
  const submissions = db.table('Submissions');
  const submission = findBy_(submissions.rows, 'id', text_(request.submissionId));
  if (!submission) fail_('Work submission not found.');
  if (payload.decision !== 'Approved' && payload.decision !== 'Needs Revision') {
    fail_('Please choose Approved or Needs Revision.');
  }
  const note = text_(payload.adminNote);
  if (payload.decision === 'Needs Revision' && !note) {
    fail_('Please enter a short note explaining what the student should revise.');
  }
  assertLengths_([[note, 'Note', 2000]]);

  const previousHours = submissionStatus_(submission) === 'Approved' ? submission.approvedHours : 0;
  let hours = 0;
  if (payload.decision === 'Approved') {
    const requested =
      payload.approvedHours === undefined ? submission.claimedHours : payload.approvedHours;
    assertHours_(requested, 'Approved hours');
    hours = roundHours_(requested);
  }
  patchRecord_(submissions, submission, {
    status: payload.decision, approvedHours: hours, adminNote: note,
  });

  const volunteer = findVolunteer_(db, submission.volunteerEmail);
  if (volunteer) {
    patchRecord_(db.table('Volunteers'), volunteer, {
      approvedHours: Math.max(0, roundHours_(volunteer.approvedHours + (hours - previousHours))),
      pendingHours: pendingHoursFor_(db, volunteer.email),
    });
  }
  return toSubmission_(submission);
}

function reviewProposal_(ctx, request) {
  const payload = isObject_(request.payload) ? request.payload : {};
  const proposals = ctx.db.table('Proposals');
  const proposal = findBy_(proposals.rows, 'id', text_(request.proposalId));
  if (!proposal) fail_('Proposal not found.');
  if (payload.decision !== 'Approved' && payload.decision !== 'Rejected') {
    fail_('Please choose Approved or Rejected.');
  }
  const comment = text_(payload.adminComment);
  assertLengths_([[comment, 'Comment', 2000]]);
  return toProposal_(
    patchRecord_(proposals, proposal, { status: payload.decision, adminComment: comment })
  );
}

function validateAnnouncement_(payload) {
  const v = {
    title: text_(payload.title),
    date: text_(payload.date),
    time: text_(payload.time),
    location: text_(payload.location),
    description: text_(payload.description),
    photoRequired: payload.photoRequired === true,
  };
  if (v.title.length < 3) fail_('Please enter a drive title (at least 3 characters).');
  if (!isIsoDate_(v.date)) fail_('Please select a date for this work drive.');
  if (!v.time) fail_('Please enter the drive timing.');
  if (!v.location) fail_('Please enter the drive location.');
  if (v.description.length < 8) {
    fail_('Please add brief instructions or description for students.');
  }
  const expected = payload.expectedHours === undefined ? null : payload.expectedHours;
  if (expected !== null) assertHours_(expected, 'Expected hours');
  const cap = payload.maxVolunteers === undefined ? null : payload.maxVolunteers;
  if (cap !== null && (!Number.isInteger(cap) || cap < 1)) {
    fail_('Volunteer cap must be a whole number of at least 1 (or leave blank for unlimited).');
  }
  assertLengths_([
    [v.title, 'Drive title', 200],
    [v.time, 'Drive timing', 100],
    [v.location, 'Drive location', 300],
    [v.description, 'Description', 5000],
  ]);
  v.expectedHours = expected === null ? 0 : roundHours_(expected);
  v.maxVolunteers = cap;
  return v;
}

function createAnnouncement_(ctx, payload) {
  const fields = validateAnnouncement_(payload);
  const db = ctx.db;
  const announcements = db.table('Announcements');
  // Include ids still referenced elsewhere, so a hand-deleted drive's id is never reused.
  const id = nextId_('ann-', 3, [
    pluck_(announcements.rows, 'id'),
    pluck_(db.table('Signups').rows, 'announcementId'),
    pluck_(db.table('Submissions').rows, 'announcementId'),
  ]);
  const row = appendRecord_(announcements, Object.assign({}, fields, {
    id: id, status: 'Open', createdAt: new Date().toISOString(),
  }));
  return toAnnouncement_(row, []);
}

function requireAnnouncement_(db, id) {
  const announcement = findBy_(db.table('Announcements').rows, 'id', text_(id));
  if (!announcement) fail_('Work announcement not found.');
  return announcement;
}

function updateAnnouncement_(ctx, request) {
  const announcement = requireAnnouncement_(ctx.db, request.id);
  const fields = validateAnnouncement_(isObject_(request.payload) ? request.payload : {});
  patchRecord_(ctx.db.table('Announcements'), announcement, fields);
  return toAnnouncement_(announcement, joinedEmailsFor_(ctx.db, announcement.id));
}

function toggleAnnouncementStatus_(ctx, request) {
  const announcement = requireAnnouncement_(ctx.db, request.id);
  if (ANNOUNCEMENT_STATUSES_.indexOf(request.status) === -1) fail_('Please choose Open or Closed.');
  patchRecord_(ctx.db.table('Announcements'), announcement, { status: request.status });
  return toAnnouncement_(announcement, joinedEmailsFor_(ctx.db, announcement.id));
}

function validateGroup_(payload, otherGroups, duplicateMessage) {
  const name = text_(payload.name);
  const description = text_(payload.description);
  if (name.length < 2) fail_('Please enter a group name (at least 2 characters).');
  const isTaken = otherGroups.some(function (group) {
    return group.name.toLowerCase() === name.toLowerCase();
  });
  if (isTaken) fail_(duplicateMessage);
  assertHours_(payload.defaultTargetHours, 'Default target hours');
  assertLengths_([[name, 'Group name', 120], [description, 'Group description', 2000]]);
  return {
    name: name,
    defaultTargetHours: roundHours_(payload.defaultTargetHours),
    description: description,
  };
}

function makeGroupId_(rows, name) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28);
  const base = 'grp-' + (slug || 'group');
  let id = base;
  for (let counter = 2; findBy_(rows, 'id', id); counter += 1) id = base + '-' + counter;
  return id;
}

function createGroup_(ctx, payload) {
  const groups = ctx.db.table('Groups');
  const fields = validateGroup_(payload, groups.rows, 'A group with this name already exists.');
  fields.id = makeGroupId_(groups.rows, fields.name);
  return toGroup_(appendRecord_(groups, fields));
}

function requireGroup_(db, groupId) {
  const group = findBy_(db.table('Groups').rows, 'id', text_(groupId));
  if (!group) fail_('Volunteer group not found.');
  return group;
}

function updateGroup_(ctx, request) {
  const db = ctx.db;
  const group = requireGroup_(db, request.groupId);
  const others = db.table('Groups').rows.filter(function (row) { return row !== group; });
  const fields = validateGroup_(
    isObject_(request.payload) ? request.payload : {}, others, 'Another group already uses this name.'
  );
  patchRecord_(db.table('Groups'), group, fields);

  if (isObject_(request.options) && request.options.applyToNonCustomMembers === true) {
    const volunteers = db.table('Volunteers');
    volunteers.rows.forEach(function (volunteer) {
      if (volunteer.groupId === group.id && volunteer.customTarget === null) {
        patchRecord_(volunteers, volunteer, { targetHours: fields.defaultTargetHours });
      }
    });
  }
  return toGroup_(group);
}

function deleteGroup_(ctx, payload) {
  const db = ctx.db;
  const group = requireGroup_(db, payload.groupId);
  const volunteers = db.table('Volunteers');
  // Unassign members first: a failure part-way leaves an empty group, not dangling links.
  volunteers.rows.forEach(function (volunteer) {
    if (volunteer.groupId === group.id) patchRecord_(volunteers, volunteer, { groupId: null });
  });
  db.table('Groups').sheet.deleteRow(group._row);
  return null;
}

function assignVolunteersToGroup_(ctx, payload) {
  const db = ctx.db;
  const group = requireGroup_(db, payload.groupId);
  // The list replaces the membership, so a missing list must not empty the group.
  if (!Array.isArray(payload.emails)) fail_('Please choose the volunteers for this group.');
  const wanted = payload.emails.map(normalizeEmail_);
  const volunteers = db.table('Volunteers');
  volunteers.rows.forEach(function (volunteer) {
    if (wanted.indexOf(volunteer.email) !== -1) {
      const patch = { groupId: group.id };
      if (volunteer.customTarget === null) patch.targetHours = group.defaultTargetHours;
      patchRecord_(volunteers, volunteer, patch);
    } else if (volunteer.groupId === group.id) {
      patchRecord_(volunteers, volunteer, { groupId: null });
    }
  });
  return toGroup_(group);
}

function updateVolunteerTargetHours_(ctx, request) {
  const payload = isObject_(request.payload) ? request.payload : {};
  const db = ctx.db;
  const volunteer = requireVolunteer_(db, request.email);
  const patch = {
    groupId: resolveGroupId_(db, payload.groupId, volunteer.groupId, 'Selected group not found.'),
  };
  const group = findBy_(db.table('Groups').rows, 'id', patch.groupId);
  if (!payload.customTarget && group) {
    patch.customTarget = null;
    patch.targetHours = group.defaultTargetHours;
  } else {
    assertHours_(payload.targetHours, 'Target hours');
    patch.targetHours = roundHours_(payload.targetHours);
    patch.customTarget = payload.customTarget ? patch.targetHours : null;
  }
  return toVolunteer_(patchRecord_(db.table('Volunteers'), volunteer, patch));
}

function resetVolunteerPin_(ctx, payload) {
  const volunteer = requireVolunteer_(ctx.db, payload.email);
  const pin = String(Number.parseInt(randomHex_().slice(0, 8), 16) % 10000).padStart(4, '0');
  patchRecord_(ctx.db.table('Volunteers'), volunteer, newPinFields_(pin));
  clearAttempts_('student', volunteer.email);
  return { email: volunteer.email, temporaryPin: pin };
}

function updatePinnedNotice_(ctx, payload) {
  const message = text_(payload.message);
  if (message.length < 5) fail_('Please write a short notice (at least 5 characters).');
  assertLengths_([[message, 'Notice', 2000]]);
  appendNotice_(ctx.db, message);
  return currentNotice_(ctx.db);
}

/** The Notices tab keeps history; its last row is the pinned notice. */
function appendNotice_(db, message) {
  const notices = db.table('Notices');
  appendRecord_(notices, {
    noticeId: nextId_('ntc-', 3, [pluck_(notices.rows, 'noticeId')]),
    message: message,
    updatedAt: new Date().toISOString(),
  });
}
