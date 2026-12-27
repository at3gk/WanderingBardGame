# Store forms: answers ready to copy

Checked on 2026-12-25 (run 453). Google's help pages cannot be opened from the
build container, so the Play rules below come from search summaries of them:
read each question on the form itself before answering. Apple's come from the
App Review Guidelines page.

Privacy page: https://at3gk.github.io/WanderingBardGame/privacy.html

## Google Play

| Question | Answer | Why |
|---|---|---|
| Data safety: collects or shares user data? | No, neither | The app has no INTERNET permission, and `tools/android-smoke.mjs` checks the built APK for it. The form and the privacy link are required even so. |
| Ads | No | |
| In-app purchases | No | |
| App access | Everything is open, no login | |
| Target age groups | 5 and under, 6-8, 9-12, 13 and over | It is made for a child of five to nine and for the parent. Any group under 13 puts it under the Families policy. |
| Appeals to children | Yes | |
| Families policy | Meets it | No ads, so no certified ad SDK and no age screen. No links out of the app. No chat. |
| Content rating (IARC) | "No" to violence, fear, language, substances, gambling, chat, location, purchases | Coins are earned by playing and cannot be bought. |
| News, health, finance, government | No | |
| Target API level | 37 | 36 is the least allowed from 31 August 2026. |

If the data-safety form asks about files handed to another app: a saved walk or a
postcard goes only where the player sends it, from the phone's own screen. Read the
form's definition of "sharing" there. The summaries did not settle that case.

Not chosen for you: whether to pick "5 and under" at all. The game asks for no
reading, and small children are who it is handed to, but that group draws the
closest review.

**The slow step.** A personal developer account made after 13 November 2023 must run
a closed test with at least 12 testers, opted in for 14 days in a row, before it
may publish. Start it as soon as the account exists. Organisation accounts are
reported to be exempt.

## App Store

| Question | Answer |
|---|---|
| App Privacy | Data Not Collected |
| Age rating | No to every content question |
| Kids Category | Allowed: no ads, no analytics, no purchases, and no links out of the app. Choose the 6-8 band. |
| Privacy policy | The address above, **and** a copy that is easy to find inside the app (guideline 5.1.1(i)). A link out would need a parental gate in the Kids Category, so the app must show the words itself. Not built yet: roadmap M27. |

## Pictures

Ready to upload, in `docs/store/pictures/` (run 457), all taken from the running game:

| Where | File | Size |
|---|---|---|
| Play: icon | `icon-512.png` | 512x512 |
| Play: feature graphic | `feature.jpg` | 1024x500 |
| Play: phone screenshots | `1-walk` to `5-find` | 1080x1920, two to eight allowed |
| Play: sideways ones | `wide-1` to `wide-3` | 1920x1080, reported to be needed for being featured |
| Apple: icon | already inside the app | 1024x1024, no transparency |
| Apple: screenshots | `SET=iphone` and `SET=ipad` with `tools/store-shots.mjs` | 1320x2868 and 2064x2752 |

Take them again after a change to the staff or the look: `tools/store-shots.mjs`. The icon is
drawn in `docs/store/art/icon.svg`.

## Only the human can

1. Make the accounts and pay their fees.
2. Give a contact email address; Play shows it on the listing.
3. Choose the price, read these answers over, and press submit.
