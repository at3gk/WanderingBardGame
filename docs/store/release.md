# Release: what is left, and how sure we are

Written in runs 462 and 463. The answers to the store's questions are in `forms.md`, the
words in `listing.md`.

## Only the human can do these

In this order. Steps 1 and 2 cost nothing and decide whether the rest is worth doing.

1. **Play it on a real Android phone** (25 minutes). Open
   https://github.com/at3gk/WanderingBardGame/releases/tag/android-test on the phone,
   install the app, and walk for 20 minutes. Is it smooth? Does the phone get hot? Which
   phone is it?
2. **Hand it to a child of five to nine** (10 minutes). Say only "tap when the notes
   reach the line". Do they reach a campfire?
3. **Make a Google Play developer account** and pay its fee. You will need a contact email.
4. **Make the upload key** (5 minutes, below), once, on your own computer.
5. **Make the app in Play Console**: name, words, pictures and forms from this folder.
   Upload the bundle to a *closed test* first. A new personal account needs 12 testers
   for 14 days in a row before it may publish.
6. **Choose the price and press submit.**
7. Later, for iPhone: "The iPhone", below.

## The upload key

It proves an upload comes from you. Google keeps the key that phones check, so a lost
upload key can be replaced by asking Google. Never put it in the repository.

1. On a Mac or Linux, or in Git Bash on Windows, in a copy of this repository:
   `BARD_KEY_PASSWORD='choose a long one' sh tools/upload-key.sh ~/upload.p12`
2. On GitHub: Settings, Secrets and variables, Actions, "New repository secret", twice:
   `BARD_UPLOAD_KEY` holds everything in `upload.p12.txt`, and
   `BARD_UPLOAD_KEY_PASSWORD` holds the password.
3. Keep `upload.p12` and the password somewhere safe. Delete `upload.p12.txt`.

## Getting the bundle

Actions, "Android test app", "Run workflow" on main. When it is green, download
`wandering-bard-play` at the foot of the run. Inside is `wandering-bard.aab`, the file Play
Console asks for. Its build number is the run's, so each one is higher than the last.

Until the two secrets exist there is no such download. Each run still signs the bundle
with a key it throws away, so those steps are tried. What has never been tried is Play
accepting it. `emulator-only-release-apk` is not for a phone or a shop.

## The iPhone

You need no Mac. About 45 minutes, once, after Apple has accepted the account. Apple's
pages change; trust them over this list.

1. **Join the Apple Developer Program** at developer.apple.com and pay its yearly fee.
   Your **Team ID** is on the account page under Membership.
2. **Register the app id**: developer.apple.com, Certificates, Identifiers & Profiles,
   Identifiers, "+", App IDs, App. Bundle ID, explicit: `io.github.at3gk.wanderingbard`.
   Tick no capabilities.
3. **Make the app**: appstoreconnect.apple.com, Apps, "+", New App. Choose iOS and that
   bundle id. The name is in `listing.md`. This does not put anything on sale.
4. **Make a key**: App Store Connect, Users and Access, Integrations, App Store Connect
   API, Team Keys, "+". Its access must be **Admin**: Apple signs an app for the shop with
   nothing less. Download the `.p8` file; Apple offers it only once.
5. On GitHub: Settings, Secrets and variables, Actions, "New repository secret", four times:

   | Name | What goes in it |
   |---|---|
   | `APPLE_TEAM_ID` | the ten letters and digits from step 1 |
   | `APPLE_KEY_ID` | the Key ID beside the key |
   | `APPLE_ISSUER_ID` | the Issuer ID above the list of keys |
   | `APPLE_KEY` | the whole text of the `.p8` file, first and last lines too |

   The key can do anything to your App Store account. Keep the file somewhere safe, never in
   the repository, and revoke it on the same page if it gets out.
6. **Send it**: Actions, "Send iPhone app to TestFlight", "Run workflow" on main.
   It sends the app to your account and stops there: it submits nothing for sale.
7. **Play it**: in App Store Connect, TestFlight, make an internal group with yourself in
   it. Install Apple's TestFlight app on the iPhone and sign in with the same account.

What has been tried: every pull request builds the archive this sends and looks inside it
(`tools/ios-archive.sh`). What has not, because it takes an account: Apple signing it and
accepting it (`tools/ios-send.sh`). Expect the first run to need a fix; its log says what
Apple objected to.

## "Done means", line by line

The list is DESIGN.md's. *Lab* means a browser or an emulator, which can't speak for a
real phone's speed, heat, sound or feel.

| Line | Lab | A real phone |
|---|---|---|
| First tap within 5 s of a cold start | About 3.5 s with the files already on the phone, processor slowed four times (`first-tap.mjs`, less the download). The web demo took 5.1 to 5.7 s on the same slow machine, 2 s of it download | not measured |
| Staff lines 10 px apart, next note never covered, 3 to 1 at every hour | Worst note 3.4 to 1, letters 5.1, lines 4.2 (`staff-contrast.mjs`) | not reported |
| Taps in time within 30 s without reading | The first note waits, and one tap starts the tune (`first-note.mjs`). A program can't be a newcomer | needs a person |
| A leg takes 5 to 7 minutes | Every day for two years (`legPace.test.ts`) | not reported |
| Controls low and 48 px, sound can be off | Yes (`sound-switch.mjs`, `practice.mjs`) | not reported |
| A call, lock, app switch, headphones, back and being killed lose nothing | Yes, in a browser (`interrupt.mjs`) and in the installed app (`android-smoke.mjs`) | not reported |
| Works in aeroplane mode from the first launch | Yes: the emulator is put in it first | not reported |
| Steady and cool for 20 minutes | Can't be judged here | **step 1** |
| No ads, tracking, accounts or network calls | The app has no internet permission, checked on the built release | the same build |
| Played on a real phone, and a child reached a fire | | **steps 1 and 2** |
| Listing, icon, pictures and forms ready | Yes: this folder | not seen on a phone |

The iPhone app has the same game and has only met a simulator.
