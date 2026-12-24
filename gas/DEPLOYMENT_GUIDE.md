# Backend deployment guide (about 5 minutes)

Do everything while signed in to the dedicated Paryavaran Mitra Google account only. The portal will store its data and photos in that account.

## 1. Paste the scripts

1. Create a new Google Sheet, for example `Paryavaran_Mitra_Volunteer_DB`. Leave sharing as **Restricted**.
2. Open **Extensions > Apps Script**.
3. Replace everything in `Code.gs` with the contents of `gas/Code.gs`.
4. Click **+ > Script**, name it `Setup`, and paste the contents of `gas/Setup.gs`.
5. Save.

## 2. Run the setup

1. Choose `setupPortal` in the function list and click **Run**.
2. Approve the permissions. If Google shows "Google hasn't verified this app", choose **Advanced > Go to (project name)**. This is your own script.
3. The execution log should end with the Sheet and folder links. The Sheet now has 8 portal tabs (the original empty `Sheet1` can be deleted), and Drive has a `Paryavaran_Mitra_Portal` folder.

Running `setupPortal` again is safe. It never erases rows or replaces secrets.

## 3. Set the admin passcode (required)

**Admin sign-in does not work until you do this.** Setup stores the placeholder `2026`, which is public because it is in the source code. The portal refuses every admin sign-in while `ADMIN_PASSCODE` is missing, is `2026`, or is shorter than 8 characters. Spaces at the start or end do not count.

1. Open **Project Settings** (gear icon) **> Script Properties > Edit script properties**.
2. Change `ADMIN_PASSCODE` to a private value of at least 8 characters. **Use digits only if anyone will sign in from a phone:** the admin login field opens a number pad, which on many phones has no letters. Avoid guessable numbers such as birthdays, phone numbers or `12345678`.
3. Save. The change applies immediately, with no new deployment.

Changing the passcode later signs out every admin. Setting it back to `2026` or to a short value does the same and turns admin sign-in off again.

Do not edit or delete `HMAC_SECRET` or `PIN_PEPPER`, and never share them. Without `PIN_PEPPER`, every student needs a PIN reset.

## 4. Deploy the web app

1. Click **Deploy > New deployment**, then the gear icon **> Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**. Do not choose "Anyone with Google account".
3. Click **Deploy** and copy the **Web app URL**, which ends in `/exec`.
4. Open that URL in a private window. You should see `{"ok":true,"service":"Paryavaran Mitra Portal API"}`.

## 5. Connect Vercel

1. In the Vercel project, open **Settings > Environment Variables**.
2. Set `VITE_APPS_SCRIPT_URL` to the `/exec` URL and `VITE_USE_MOCK_API` to `false`.
3. **Redeploy**. These values are read at build time, so an existing deployment does not pick them up.

## 6. Quick check

1. Register a test student. Only the waiting screen should appear.
2. Sign in as admin, approve the student, and post a drive with a cap of 1 and photo required.
3. As the student, join the drive and submit work with a photo.
4. As admin, check the photo, star it, confirm the copy in `Keep_Forever_Highlights`, and approve the hours.

## Updating the code later

Paste and save the new code, then use **Deploy > Manage deployments > Edit > Version: New version > Deploy**. This keeps the same URL. "New deployment" creates a different URL and leaves the portal on the old code.

If `Setup.gs` or the tab columns changed, run `setupPortal` again first.

## Troubleshooting

| Problem | Fix |
|---|---|
| "The portal backend is not set up yet", or a tab, column or folder is missing | Run `setupPortal` |
| The browser reports a CORS or network error | Check that access is **Anyone** and the URL ends in `/exec` |
| Code changes have no effect | Publish a new version, as described above |
| "Admin passcode has not been configured" | Set `ADMIN_PASSCODE` to at least 8 characters, as in step 3 |
| Admin login is locked | Wait 15 minutes, or run `clearAdminLoginLock` in the editor |
| A student is locked out or forgot the PIN | Reset the PIN from the admin dashboard |
| Everyone must be signed out | Delete `HMAC_SECRET` in Script Properties, then run `setupPortal` |

Notes for day-to-day use:

- Do not rename tabs or column headers.
- A copy made with **File > Make a copy** does not include the Script Properties, so existing PINs will not work in it.
- Never empty `Keep_Forever_Highlights`. When storage is low, delete old folders inside `Submissions`. Unstarred photos in them will no longer appear in the portal.
