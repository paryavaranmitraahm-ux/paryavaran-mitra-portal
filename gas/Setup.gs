/**
 * One-time setup for the Paryavaran Mitra Portal. Run setupPortal() from the
 * Apps Script editor of the dedicated Google Sheet. It is safe to run again: it
 * adds whatever is missing and never erases rows or replaces existing secrets.
 *
 * SECURITY: setup stores a public placeholder as ADMIN_PASSCODE. It cannot be
 * used to sign in. Admin sign-in stays off until ADMIN_PASSCODE is changed to a
 * private value of at least 8 characters in Project Settings > Script Properties.
 */

const ROOT_FOLDER_NAME_ = 'Paryavaran_Mitra_Portal';
const SUBMISSIONS_FOLDER_NAME_ = 'Submissions';
const HIGHLIGHTS_FOLDER_NAME_ = 'Keep_Forever_Highlights';
const WELCOME_NOTICE_ =
  'Welcome to the Paryavaran Mitra Student Volunteering Portal. ' +
  "New drives and updates from Ma'am will appear here.";

function setupPortal() {
  const lock = LockService.getScriptLock();
  lock.waitLock(LOCK_WAIT_MS_);
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    if (!spreadsheet) {
      throw new Error('Open the portal Google Sheet, then use Extensions > Apps Script to run this.');
    }

    Object.keys(SCHEMA_).forEach(function (name) {
      ensureTab_(spreadsheet, name);
    });

    const properties = PropertiesService.getScriptProperties();
    properties.setProperty('SPREADSHEET_ID', spreadsheet.getId());
    ensureProperty_(properties, 'HMAC_SECRET', function () { return randomHex_() + randomHex_(); });
    ensureProperty_(properties, 'PIN_PEPPER', function () { return randomHex_() + randomHex_(); });
    ensureProperty_(properties, 'ADMIN_PASSCODE', function () { return PLACEHOLDER_ADMIN_PASSCODE_; });

    const root = ensureFolder_(properties, 'ROOT_FOLDER_ID', DriveApp.getRootFolder(), ROOT_FOLDER_NAME_);
    const submissions = ensureFolder_(
      properties, 'SUBMISSIONS_FOLDER_ID', root, SUBMISSIONS_FOLDER_NAME_
    );
    const highlights = ensureFolder_(
      properties, 'HIGHLIGHTS_FOLDER_ID', root, HIGHLIGHTS_FOLDER_NAME_
    );

    const db = openDb_();
    if (db.table('Notices').rows.length === 0) appendNotice_(db, WELCOME_NOTICE_);
    saveSetting_(db, 'sheetUrl', spreadsheet.getUrl(), 'This Google Sheet. Keep it private.');
    saveSetting_(db, 'rootFolderUrl', root.getUrl(), 'Main portal folder in Google Drive.');
    saveSetting_(db, 'submissionsFolderUrl', submissions.getUrl(), 'Photos uploaded by students.');
    saveSetting_(db, 'highlightsFolderUrl', highlights.getUrl(), 'Starred photos. Never delete these.');
    SpreadsheetApp.flush();

    Logger.log('Portal setup complete.');
    Logger.log('Google Sheet: ' + spreadsheet.getUrl());
    Logger.log('Portal folder: ' + root.getUrl());
    Logger.log('Submissions folder: ' + submissions.getUrl());
    Logger.log('Highlights folder: ' + highlights.getUrl());
    if (!adminPasscode_()) {
      Logger.log(
        'ACTION REQUIRED: admin sign-in is disabled until you set a private ADMIN_PASSCODE in ' +
          'Project Settings > Script Properties. Use at least 8 characters, digits only if you ' +
          'sign in from a phone.'
      );
    }
  } finally {
    lock.releaseLock();
  }
}

/** Run from the editor if the admin login is locked after too many wrong passcodes. */
function clearAdminLoginLock() {
  clearAttempts_('admin', '');
  Logger.log('Admin login lock cleared.');
}

function ensureProperty_(properties, name, makeValue) {
  const current = properties.getProperty(name);
  if (!current || !String(current).trim()) properties.setProperty(name, makeValue());
}

/** Creates the tab if needed and appends missing headers. Existing cells are never changed. */
function ensureTab_(spreadsheet, name) {
  const sheet = spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
  const width = sheet.getLastColumn();
  const headers = width
    ? sheet.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h).trim(); })
    : [];
  const missing = SCHEMA_[name].columns
    .map(function (column) { return column[0]; })
    .filter(function (header) { return headers.indexOf(header) === -1; });

  if (missing.length) {
    const lastColumnNeeded = headers.length + missing.length;
    if (lastColumnNeeded > sheet.getMaxColumns()) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), lastColumnNeeded - sheet.getMaxColumns());
    }
    sheet.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]);
  }
  const allHeaders = headers.concat(missing);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, allHeaders.length).setFontWeight('bold');

  // Plain-text columns keep phone numbers, dates and ids exactly as entered.
  const dataRows = sheet.getMaxRows() - 1;
  if (dataRows > 0) {
    SCHEMA_[name].columns.forEach(function (column) {
      if (cellFormat_(column[1]) !== '@') return;
      sheet.getRange(2, allHeaders.indexOf(column[0]) + 1, dataRows, 1).setNumberFormat('@');
    });
  }
}

/** Reuses the stored folder, then one with the same name, and creates it only as a last resort. */
function ensureFolder_(properties, propertyName, parent, folderName) {
  const storedId = properties.getProperty(propertyName);
  if (storedId) {
    try {
      const stored = DriveApp.getFolderById(storedId);
      if (!stored.isTrashed()) return stored;
    } catch (err) {
      Logger.log('Stored folder for ' + propertyName + ' is unavailable; looking for it by name.');
    }
  }
  const folder = findChildFolder_(parent, folderName) || parent.createFolder(folderName);
  properties.setProperty(propertyName, folder.getId());
  return folder;
}

/** Settings is a reference tab for people. The API does not read it. */
function saveSetting_(db, key, value, description) {
  const settings = db.table('Settings');
  const existing = findBy_(settings.rows, 'key', key);
  if (existing) patchRecord_(settings, existing, { value: value });
  else appendRecord_(settings, { key: key, value: value, description: description });
}
