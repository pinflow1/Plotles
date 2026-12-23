# Putting Plotless on Google Play

Plotless goes to Google Play as a **Trusted Web Activity**: a thin Android app that opens the website full screen. The website stays the product, so every change you deploy reaches the Android app straight away. A new Play release is only needed when the wrapper itself changes (once a year, for Google's target-level rule).

Checked in December 2026. Google changes these rules often, so if a Play Console screen says something different, trust the screen.

## Already in the repo

- The web manifest (`app/manifest.ts`), the icons, and a service worker (`public/sw.js`) that turns "offline", 404 and 5xx pages into normal screens, because the Android wrapper counts those as crashes.
- Opening the app lands on `/dashboard` (or `/login`), never a marketing page.
- Terms (`/terms`), Privacy Policy (`/privacy`), account deletion in Settings and at `/delete-account`, and Report and Block.
- `/.well-known/assetlinks.json`, served from two environment variables (step 6).

## Steps, in order

### 1. Play developer account

Create it at play.google.com/console and verify your identity. New personal accounts also confirm a real Android phone (Android 10 or newer) through the Play Console app.

The account type decides the timeline:

- **Personal, created after 13 Nov 2023:** run a *closed test* with at least 12 testers who stay opted in for 14 days in a row before you can apply for production. Plan on about three weeks from first upload to launch. Open testing is not available to these accounts yet, and does not count.
- **Organization:** no testing requirement, but it needs a D-U-N-S number and business details.

### 2. The web address the app is tied to

Right now that is `https://plotless-rose.vercel.app`. A custom domain is better long term. Switching later means a new Android build and `assetlinks.json` on the new domain, but not a new listing.

### 3. Build the Android package with PWABuilder

No terminal needed.

1. Go to pwabuilder.com, enter the address, then **Package for stores > Android**.
2. Package ID: `app.plotless.writer` (or your own; it can **never** change after the first upload). App name: Plotless. Version 1, version code 1. Display: standalone. Signing key: **New**.
3. Download the zip. It holds the `.aab` to upload, the signing key with its passwords, and an `assetlinks.json` for that key. **Back up the key and passwords somewhere safe.** Every later update needs the same key.

PWABuilder's packages now target Android 16 (API 36), which Google requires for new apps.

### 4. Create the app and start the closed test

In Play Console: Create app, name **Plotless**, English, App, Free. Then Closed testing, create a release, upload the `.aab`, and add your testers (an email list or a Google Group). Accept Play App Signing when asked.

### 5. Copy the app signing fingerprint

Open the app's **App signing** page in Play Console and copy the **SHA-256** of the *App signing key certificate*. That is the key Google signs the installed app with, so it is the one Android checks.

### 6. Tell the website about the app

In Vercel, Settings > Environment Variables, add:

| Name | Value |
| --- | --- |
| `ANDROID_PACKAGE_NAME` | the Package ID from step 3 |
| `ANDROID_SHA256_FINGERPRINTS` | the SHA-256 from step 5, a comma, then the one from PWABuilder's `assetlinks.json` |

Redeploy, then open `/.well-known/assetlinks.json` in a browser. It should list your package and both fingerprints. With the variables unset it shows `[]`.

### 7. Test it on a phone

Install from the closed-test link. The app should open full screen with **no address bar**. A bar means Android couldn't match the fingerprint: recheck steps 5 and 6.

### 8. Store listing and forms, then production

Drafts are below. After 14 days with 12 testers, choose **Apply for production**, then release.

## Store listing drafts

- **App name:** Plotless
- **Short description (80 characters max):** A quiet place to write, alone or with other writers.
- **Category:** Productivity
- **Contact email:** your support email, the one on the Terms and Privacy pages
- **Privacy policy:** https://plotless-rose.vercel.app/privacy
- **App icon:** `plotless-play-store-icon-512.png` (repo root, 512 x 512)
- **Still to make:** a feature graphic (1024 x 500) and at least 2 phone screenshots. The dashboard, the editor and Collaborate show it best.

**Full description (4000 characters max):**

```
Plotless is a quiet place to write. Open a story, write a chapter, and it saves as you go. Nothing loud sits between you and the page.

WRITE
• A distraction-free editor with Focus Mode, find and replace, chapters and an outline
• Light and dark themes, a wide choice of fonts, adjustable text size and line spacing
• A streak and a heatmap that show how you write, with no scores and no rankings

ORGANIZE
• Stories with covers, word goals and deadlines
• Ideas: catch a line, a character or a twist before it's gone

WRITE WITH OTHERS
• Choose how each story is written: alone, with one writer or several, openly or anonymously, publicly or privately
• Find writers, and stories that are looking for writers, all inside Plotless
• Edit together in real time

YOURS TO KEEP
• Export your stories whenever you like
• Report and block tools, and you can delete your account and your data from Settings

Plotless is for people 13 and older.
```

Add Notes, Next up, pictures and beta readers to the description once they are live.

## Forms in Play Console

**Data safety.** Drafted from the Privacy Policy. The form's wording changes, so check each item against its own help text.

- Data collected: yes. Shared with third parties: no. Vercel (hosting), Liveblocks (live editing) and the database host process data on Plotless's behalf and don't use it for their own purposes.
- Personal info: email address, name (the pen name, and the optional private real name), user IDs, other info (optional bio, genres, interests).
- Photos: profile picture, story covers, pictures added to pages. All optional.
- Messages: other in-app messages (collaboration requests).
- App activity: other user-generated content (stories, chapters, ideas, reports), and app interactions (daily word counts for streaks).
- Server logs (IP address, browser and device type) are kept by Vercel for security. Read the form's help text on how to declare IP addresses.
- Not collected: location, contacts, camera, microphone, payment details, advertising ID. No ads.
- Encrypted in transit: yes (HTTPS). Users can ask for their data to be deleted: yes.
- Account creation: email and password. Account deletion: in the app (Settings, Delete my account) and on the web at https://plotless-rose.vercel.app/delete-account

**Target audience:** 13 and older only. This matches the Terms and the Privacy Policy, and PWABuilder apps can't target children.

**Content rating:** answer the questionnaire truthfully. Say that users share content with each other (public stories, collaboration). There are no purchases and no location sharing.

**User-generated content policy:** Google wants in-app reporting and blocking, moderation and clear terms. Plotless has all three: Report and Block in the app, reports reviewed at `/admin/reports`, and the Terms of Use.

## After launch

- Website changes never need a Play release.
- Each year around August Google raises the required target level. Rebuild in PWABuilder with the **same Package ID** and the **same key ("Use mine")**, give it a higher version code, and upload the new `.aab`.
