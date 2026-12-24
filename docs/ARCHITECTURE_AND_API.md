# Architecture and API contract

## Overview

```
Browser (React PWA on Vercel)
   |  POST text/plain  {action, token, payload}
   v
Apps Script web app (gas/Code.gs, runs as the portal owner)
   |-- Google Sheet          private database, 8 tabs
   |-- Google Drive          photos and starred highlights
   |-- Script Properties     secrets and folder IDs
   |-- CacheService          login attempt counters
   `-- LockService           one writer at a time
```

The frontend types in `src/types/portal.ts` and the rules in `src/lib/studentLogic.ts`, `src/lib/adminLogic.ts` and `src/lib/validation.ts` are the source of truth. `gas/Code.gs` mirrors them, including error text. Intentional differences are listed under [Stricter than mock mode](#stricter-than-mock-mode).

## Google Sheet

`setupPortal()` creates these tabs with frozen, bold headers. Columns are found by header text, so they can be reordered and extra columns can be added. Do not rename a header.

Text columns use the plain-text format, so phone numbers, dates and IDs are stored exactly as entered. Text that could start a formula (`=`, `+`, `-`, `@`) is written with a leading apostrophe and read back without it. "JSON" columns hold a JSON array.

### Volunteers (key: `email`)

| Column | Type | Notes |
|---|---|---|
| volunteerId | text | `PM-0001`, sequential |
| email | text | lowercase login ID |
| fullName, gender | text | |
| phone | text | 10 digits |
| emergencyContactName, emergencyContactPhone | text | `emergencyContact` in the API |
| cityArea, college, collegeRollNumber, courseYear | text | roll number is uppercased |
| skillsInterests | JSON | string array |
| initialProposalTitle, initialProposalDescription | text | `initialProposal` in the API; blank = `null` |
| accountStatus | text | `Pending`, `Approved`, `Rejected`. Any other value is treated as `Pending` |
| groupId | text | blank = `null` |
| targetHours | number | |
| customTarget | number | blank = `null` (follows the group) |
| approvedHours, pendingHours | number | |
| lastSeenAt, createdAt | text | ISO timestamp |
| pinHash, pinSalt, tokenVersion | text | private; never returned by the API |

### Groups (key: `id`)

`id` (`grp-<slug>`), `name`, `defaultTargetHours` (number), `description`

### Announcements (key: `id`)

`id` (`ann-001`), `title`, `date` (`YYYY-MM-DD`), `time`, `location`, `description`, `expectedHours` (number, 0 = flexible), `maxVolunteers` (number, blank = unlimited), `photoRequired` (TRUE/FALSE), `status` (`Open`, `Closed`), `createdAt`

### Signups (key: `signupId`)

`signupId` (`sgn-0001`), `announcementId`, `volunteerEmail`, `volunteerName`, `joinedAt`

One row per student per drive. `WorkAnnouncement.joinedEmails` is built from this tab.

### Submissions (key: `id`)

`id` (`sub-001`), `volunteerEmail`, `volunteerName`, `announcementId`, `proposalId`, `workTitle`, `whatDidYouDo`, `howDidYouDoIt`, `whereLocation`, `workDate`, `workTime`, `claimedHours` (number), `approvedHours` (number), `coVolunteers` (JSON), `peopleReached` (number), `photos` (JSON), `status` (`Pending`, `Approved`, `Needs Revision`), `adminNote`, `submittedAt`

Each stored photo is `{fileId, driveUrl, starred, fileName, compressedKb, highlightFileId?, highlightUrl?}`. The two `highlight` fields track the starred copy and are not returned.

### Proposals (key: `id`)

`id` (`prop-001`), `volunteerEmail`, `volunteerName`, `title`, `domain`, `description`, `status` (`Pending`, `Approved`, `Rejected`), `adminComment`, `createdAt`

### Notices

`noticeId` (`ntc-001`), `message`, `updatedAt`. Every published notice is kept; the last row is the pinned one.

### Settings

`key`, `value`, `description`. Reference links for people (Sheet and folder URLs). The API does not read this tab, and it never holds secrets.

## Google Drive

```
Paryavaran_Mitra_Portal/
|-- Submissions/<student email>/sub-001_<time>_<name>.jpg
`-- Keep_Forever_Highlights/     copies of starred photos
```

In the per-student folder name, characters other than letters, digits and `. _ @ + -` become `_`. Photo files are shared as anyone-with-link, view only, because the portal shows them through Drive thumbnails.

## Script Properties

| Property | Purpose |
|---|---|
| `ADMIN_PASSCODE` | Admin login. `setupPortal()` stores the placeholder `2026`, which is refused; admin access needs a private value of at least 8 characters. Changing it signs out every admin session |
| `HMAC_SECRET` | Signs session tokens. Deleting it and running `setupPortal()` again signs everyone out |
| `PIN_PEPPER` | Mixed into every PIN hash. If it is lost, every student needs a PIN reset |
| `SPREADSHEET_ID`, `ROOT_FOLDER_ID`, `SUBMISSIONS_FOLDER_ID`, `HIGHLIGHTS_FOLDER_ID` | Resource IDs |

## Transport

- `GET <web app URL>` returns `{"ok":true,"service":"Paryavaran Mitra Portal API"}`.
- All actions use `POST <web app URL>` with `Content-Type: text/plain;charset=utf-8` and `redirect: 'follow'`.

Request:

```json
{ "action": "joinAnnouncement", "token": "<session token or empty>", "payload": {} }
```

Response (always HTTP 200):

```json
{ "ok": true, "data": {} }
{ "ok": false, "error": "Message to show the user", "code": "AUTH" }
```

`code` is present only for these cases. Ordinary validation errors have no code.

| Code | Meaning | Client action |
|---|---|---|
| `AUTH` | Token missing, invalid, expired or revoked | Clear the session and ask for login |
| `FORBIDDEN` | Wrong role, or another student's data | Show the error |
| `NOT_APPROVED` | Student is Pending or Rejected | Show the error or the waiting screen |
| `RATE_LIMITED` | Too many attempts | Show the error; do not retry automatically |
| `BUSY` | Script lock not available within 15 seconds. Nothing was written | Safe to retry |
| `BAD_REQUEST` | Malformed, oversized or unknown request | Show the error |
| `ADMIN_PASSCODE_UNCONFIGURED` | `loginAdmin` only: `ADMIN_PASSCODE` is missing, `2026`, or shorter than 8 characters after trimming | Show the error; the owner must update Script Properties. Do not retry automatically |
| `CONFIG` | Setup is incomplete | Show the error; run `setupPortal()` |
| `SERVER` | Unexpected failure | Show the error. Do not retry writes automatically |

Google itself can answer with an HTML page (quota, outage, wrong deployment access). Treat a non-JSON reply as a connection error.

## Actions

"Lock" means the whole action runs inside the script lock. Student identity always comes from the token. If a payload also names an email and it differs, the call fails with `FORBIDDEN`.

### Public

| Action | Payload | `data` | Lock |
|---|---|---|---|
| `loginStudent` | `{email, pin}` | `{session: AuthSession, volunteer: Volunteer}` | attempt counter only |
| `registerStudent` | `StudentRegistrationPayload` | `{session, volunteer}` | yes |
| `loginAdmin` | `{passcode}` | `{session}` | attempt counter only |

### Student

| Action | Payload | `data` | Pending/Rejected allowed | Lock |
|---|---|---|---|---|
| `getStudentProfileByEmail` | `{email}` | `Volunteer` | yes (own record) | no |
| `getStudentBootstrap` | `{email}` | `StudentBootstrapData` | no | no |
| `markNotificationsSeen` | `{email}` | `Volunteer` | no | yes |
| `joinAnnouncement` | `{announcementId, volunteerEmail}` | `WorkAnnouncement` | no | yes |
| `submitWorkLog` | `WorkLogSubmitPayload` | `WorkSubmission` | no | yes |
| `resubmitWorkLog` | `{submissionId, payload: WorkLogSubmitPayload}` | `WorkSubmission` | no | yes |
| `submitProposal` | `ProposalSubmitPayload` | `Proposal` | no | yes |

### Admin

| Action | Payload | `data` | Lock |
|---|---|---|---|
| `getAdminBootstrap` | `{}` | `AdminBootstrapData` | no |
| `updateVolunteerStatus` | `{email, payload: VolunteerStatusUpdatePayload}` | `Volunteer` | yes |
| `reviewSubmission` | `{submissionId, payload: ReviewSubmissionPayload}` | `WorkSubmission` | yes |
| `toggleStarPhoto` | `{submissionId, photoIndex}` | `WorkSubmission` | yes |
| `reviewProposal` | `{proposalId, payload: ReviewProposalPayload}` | `Proposal` | yes |
| `createAnnouncement` | `AnnouncementPayload` | `WorkAnnouncement` | yes |
| `updateAnnouncement` | `{id, payload: AnnouncementPayload}` | `WorkAnnouncement` | yes |
| `toggleAnnouncementStatus` | `{id, status}` | `WorkAnnouncement` | yes |
| `createGroup` | `GroupPayload` | `VolunteerGroup` | yes |
| `updateGroup` | `{groupId, payload: GroupPayload, options?: {applyToNonCustomMembers?}}` | `VolunteerGroup` | yes |
| `deleteGroup` | `{groupId}` | `null` | yes |
| `assignVolunteersToGroup` | `{groupId, emails}` (replaces the membership) | `VolunteerGroup` | yes |
| `updateVolunteerTargetHours` | `{email, payload: VolunteerTargetHoursPayload}` | `Volunteer` | yes |
| `resetVolunteerPin` | `{email}` | `{email, temporaryPin}` | yes |
| `updatePinnedNotice` | `{message}` | `PinnedNotice` | yes |

`logout`, `resetDemoDatabase` and `setMockDriveLowStorage` have no backend action.

## Behaviour

### Hours

- `pendingHours` is the sum of `claimedHours` over the student's Pending submissions. Bootstrap calls compute it fresh; writes save it.
- Approving adds the approved hours, minus any hours already credited for that submission. Moving back to Needs Revision removes them. The total never drops below 0.
- `approvedHours` is adjusted, not recomputed, so a manual correction in the Sheet is kept.
- Updating a group with `applyToNonCustomMembers` changes only members whose `customTarget` is blank.

### Photos

- A new photo is an entry whose `thumbnailUrl` is a `data:` URL. An already saved photo is matched by `fileId` against that submission. Client-supplied IDs, links and `starred` flags are ignored.
- Limits: 2 photos per submission, 600 KB each after decoding, JPEG/PNG/WebP. The file's leading bytes must match the declared type.
- If saving fails, files uploaded by that call are moved to the Drive bin. Photos removed during a resubmit are also moved to the bin; their starred copies stay.
- Response: `thumbnailUrl` is `https://drive.google.com/thumbnail?id=<id>&sz=w1000`. For a starred photo, `thumbnailUrl` and `driveUrl` point to the `Keep_Forever_Highlights` copy, so it still displays after the Submissions folder is cleaned. `fileId` stays the original.

### Storage

`lowStorageAlert` is true when less than 5 GiB (5 x 1024^3 bytes) remains.

## Security model

- **Tokens** are `base64url({email, role, exp, v}).HMAC-SHA256`, valid for 7 days. `v` is the student's `tokenVersion`, or a fingerprint of the admin passcode.
- **Revocation:** a PIN reset ends that student's sessions. Changing the passcode ends admin sessions. Rejecting a student takes effect on their next call, because status is read from the Sheet every time.
- **Admin access fails closed.** While `ADMIN_PASSCODE` is unconfigured, `loginAdmin` returns `ADMIN_PASSCODE_UNCONFIGURED` and existing admin tokens fail with `AUTH`. The login check runs before the typed passcode is read and before the attempt counter, so the reply is the same for every guess and uses up no attempts.
- **PINs** are stored as SHA-256 of salt, PIN and pepper. The pepper is not in the Sheet, so an exported copy cannot be brute-forced alone.
- **Throttling** counts each attempt before checking it; a successful login clears the count. Apps Script does not expose the caller's IP, so limits are per account, or global for admin login and registration.

  | Limit | Attempts | Window |
  |---|---|---|
  | Student PIN, per account | 5 | 15 minutes |
  | Student PIN, per account | 15 | 6 hours |
  | Admin passcode, global | 10 | 15 minutes |
  | Registration, global | 500 | 1 hour |

- **Privacy:** students receive placeholders such as `hidden-volunteer-1` instead of other students' emails in `joinedEmails`. The length and their own email are preserved.
- **Logs** contain the action name and technical error, never the payload.

### Known limits

- Anyone can keep admin login locked by sending wrong passcodes. Signed-in admins are unaffected, and `clearAdminLoginLock()` in the Apps Script editor clears the lock. The same applies to a student account; a PIN reset clears it.
- PIN limits are per account only. Someone who knows many registered emails can try up to 60 PINs a day on each, so common PINs such as `1234` are at risk. The login message also reveals whether an email is registered.
- Attempt counters live in `CacheService`, which Google may clear early. The limits are then reset, not bypassed permanently.
- Signing out only removes the token from that browser. A copied token works until it expires, the PIN is reset, or the admin passcode is changed.
- Sheets has no transactions. If Google fails partway through an approval, compare the volunteer's `approvedHours` with their approved submissions.
- Registration does not verify email ownership. Orientation-Day approval is the identity check.
- Uploads hold the lock. Many simultaneous submissions can produce `BUSY`; retrying is safe.
- If the connection drops after a write but before the reply, a manual retry can create a second submission.
- Editing the Sheet by hand is not covered by the lock. Avoid deleting rows while students are active.

## Stricter than mock mode

These checks exist only on the server. None affects a flow the UI offers.

- A work log for a drive requires that the student joined it. A work log for a proposal requires their own Approved proposal.
- On resubmit, the photo rule follows the drive stored on the submission.
- Dates must be `YYYY-MM-DD`, status and gender values must be known ones, and text fields have length limits.
- `assignVolunteersToGroup` fails if `emails` is missing, instead of emptying the group.
- The wrong-passcode message is "Incorrect admin passcode. Please try again.", without the mock's demo hint.
- IDs skip past any still referenced by sign-ups or submissions, so a hand-deleted drive's ID is not reused.

## Google services used by the scripts

For test fakes. `Setup.gs` and `Code.gs` share one global scope and call no service at load time.

- `SpreadsheetApp`: `getActiveSpreadsheet`, `openById`, `flush`. Spreadsheet: `getSheetByName`, `insertSheet`, `getId`, `getUrl`, `getSpreadsheetTimeZone`
- Sheet: `getDataRange`, `getRange`, `getLastRow`, `getLastColumn`, `getMaxRows`, `getMaxColumns`, `insertRowsAfter`, `insertColumnsAfter`, `deleteRow`, `setFrozenRows`
- Range (setters chain): `getValues`, `setValues`, `setValue`, `setNumberFormat`, `setNumberFormats`, `setFontWeight`
- `DriveApp`: `getRootFolder`, `getFolderById`, `getFileById`, `getStorageUsed`, `getStorageLimit`, `Access`, `Permission`
- Folder: `getId`, `getUrl`, `isTrashed`, `getFoldersByName`, `createFolder`, `createFile(blob)`. File: `getId`, `getUrl`, `setSharing`, `setTrashed`, `makeCopy(name, folder)`
- `Utilities`: `computeDigest`, `computeHmacSha256Signature`, `base64EncodeWebSafe`, `base64DecodeWebSafe`, `base64Decode`, `newBlob` (blob `getDataAsString`), `getUuid`, `formatDate`, `Charset`, `DigestAlgorithm`. Byte arrays are signed, as in Apps Script
- `PropertiesService.getScriptProperties` (`getProperty`, `setProperty`), `CacheService.getScriptCache` (`get`, `put`, `remove`), `LockService.getScriptLock` (`waitLock`, `releaseLock`), `ContentService`, `Logger`
