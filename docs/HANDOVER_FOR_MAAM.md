# Coordinator handover

A plain guide to running the Paryavaran Mitra Student Volunteering Portal.

## Your private details

Fill these in on a printed or offline copy only. Never type them into this file or send them in a message.

- Website address: [Filled privately offline]
- Admin passcode: [Filled privately offline]
- Google account that owns the portal: [Filled privately offline]

## 1. Signing in and approving students

**To sign in:** open the website, choose **Admin Portal**, type your passcode and press **Open Admin Portal**. When you finish, press **Sign Out**, especially on a shared computer.

If you type a wrong passcode many times, sign-in pauses for about 15 minutes.

**To approve new students (Orientation Day):**

1. Open **Queue**, then **New Registrations**.
2. Check each student's details.
3. If you wish, pick a group under **Assign Group** and set their target hours.
4. Press **Approve Volunteer**, or **Reject**.

**Approving many at once:** tick **Select All Pending** (or tick students one by one), choose a group if you like, press **Approve Selected**, then **Yes, Approve**. Keep the page open until it finishes.

**Rejected by mistake?** Open **Volunteers**, choose the student and press **Approve This Volunteer**.

Until you approve them, students can only see a waiting screen.

## 2. Groups and target hours

A group is a set of students who share a target, for example one college.

- **New group:** open **Groups**, press **Create Group**, enter a name and the default target hours. Use 0 for no fixed target.
- **Add or remove students:** press **Manage Members**.
- **Change a group's target:** press **Edit Group & Hours**. Tick the box if the new target should also apply to current members. Students with their own personal target are not changed.
- **Personal target for one student:** open **Volunteers**, choose the student, set their hours and tick **Custom individual override**. Then press **Save Group & Target Hours**.
- **Deleting a group** does not delete any students. They simply have no group.

## 3. Posting work drives

1. Open **Work Drives** and press **Post New Work Announcement**.
2. Fill in the title, date, time, location and instructions.
3. Optional settings:
   - **Expected Hours:** how long the work should take (0.5 to 24, or blank).
   - **Max Volunteer Cap:** the most students who can join. Leave blank for no limit.
   - **Photo required:** students must attach 1 or 2 photos when they report their work.
4. Press **Publish Announcement**.

Use **Edit** to correct a drive. Use **Close Drive** to stop new sign-ups, and **Reopen Drive** to allow them again.

## 4. Reviewing students' work

Open **Queue**, then **Work Reviews**. For each report:

- Read what was done and look at the photos.
- **To accept it:** change **Approved Hours** if needed, add a note if you like, and press **Approve Hours**.
- **To send it back:** write what to fix in **Admin Note** and press **Request Revision**. The student can edit and send it again.

**Approved the wrong number of hours?** Open **Volunteers**, choose the student and press **Correct Hours** under that work.

If a yellow warning says the student has another report for the same drive, check both before approving.

**Hours for certificates:** open **Volunteers**, filter if you like, and press **Export Filtered CSV**. The file opens in Excel or Google Sheets.

**Keeping the best photos:** press **Star / Keep Best** under a photo. A copy is saved in the Drive folder `Keep_Forever_Highlights`. Removing the star removes only that copy. You can see all starred photos under **Notice & Drive**.

## 5. Proposals, notices and forgotten PINs

**Student proposals:** open **Queue**, then **Proposals**. Read the idea, add a comment if you like, and approve or reject it. A student can report work on a proposal once you approve it.

**Pinned notice:** open **Notice & Drive**, type your message and press **Publish Notice**. Approved students see it at the top of their Home screen.

**Forgotten PIN:**

1. Open **Volunteers** and choose the student. Make sure it is really them asking.
2. Press **Reset 4-Digit PIN**.
3. Copy the new PIN and give it to the student privately, straight away.

The old PIN stops working.

## 6. Storage and the admin passcode

### When the "below 5 GB" storage warning appears

The free Google account holds 15 GB, shared between Drive, Gmail and Google Photos.

1. Finish reviewing pending work first.
2. Star any photos you want to keep.
3. From **Notice & Drive**, press **Open Drive Submissions Folder**.
4. Move old students' photo folders to the Drive **Bin**, then empty the Bin to free the space.
5. Also clear large emails in that Gmail account if needed.

Deleted photos no longer show in the portal, though the written reports and hours remain. Starred photos stay.

**Never** delete `Keep_Forever_Highlights`, and never rename or delete the other portal folders, the Google Sheet, its tabs or its column headings.

### Changing the admin passcode

1. Sign in to the portal's Google account and open the portal's Google Sheet.
2. Open **Extensions**, then **Apps Script**.
3. Open **Project Settings** (the gear), then **Script Properties**, then **Edit script properties**.
4. Change the value of `ADMIN_PASSCODE` and save.

The new passcode must be at least 8 characters. If you sign in from a phone, use numbers only. Do not use birthdays, phone numbers or simple sequences. A shorter passcode turns admin sign-in off until you fix it.

Do not change any other setting on that screen.

## If something goes wrong

- **"Could not reach the server":** check your internet connection and try again.
- **"Could not confirm the server received this":** refresh the page and check whether your change was saved before doing it again.
- **"Busy":** wait a few seconds and retry. This can happen when many students sign up at once.
- **Anything else:** note what you pressed and the message shown, and contact whoever maintains the portal.
