# What the apps do with data

Answers for **App Privacy** in App Store Connect and **Data safety** in Play
Console, taken from the code on 29 December 2026. A person has to confirm them
in both forms. When the code changes, change this file, `PrivacyInfo.xcprivacy`
and the register in [docs/legal-rules.md](../docs/legal-rules.md).

Not a legal opinion. Definitions:
[Apple](https://developer.apple.com/app-store/app-privacy-details/),
[Google](https://support.google.com/googleplay/android-developer/answer/10787469).

## Answers that hold for everything

| Question | Answer | Why |
| --- | --- | --- |
| Tracking (Apple) | No | No advertising network, no advertising ID. Google Analytics is not in the app build. |
| Shared with third parties (Google) | No | Supabase, Hostinger, Resend, Sentry, Firebase and Cloudflare work for the operator. What a member publishes or sends to another member is their own action. |
| Encrypted in transit | Yes | Only HTTPS; Android refuses plain HTTP. |
| A way to ask for deletion | Yes | In the app: Settings, Delete account. On the web: `https://www.backpackerportal.com/me/settings`, after signing in. |
| Purpose | App functionality, account management | Data of crashes: to find faults. |
| Linked to the person | Yes | Errors carry the number of the account too. |

## Kinds of data

| Data | Where it is in the app | Apple | Google | Required |
| --- | --- | --- | --- | --- |
| Name | Registration, profile | Name | Name | Yes, with an account |
| E-mail address | Registration, contact, job alerts | Email Address | Email address | Yes, with an account |
| Phone number | Contacts for a trip | Phone Number | Phone number | No |
| Number of the account | Every signed-in request, errors | User ID | User IDs | Yes, with an account |
| Token for notifications | Only after they are switched on | Device ID | Device or other IDs | No |
| Photos | Adverts, profile, stories, state of lent gear | Photos or Videos | Photos | No |
| Messages between members | Messages | Emails or Text Messages | Other in-app messages | No |
| Adverts, reviews, questions, stories, letters to employers, reports | Everything a member writes | Other User Content | Other user-generated content | No |
| Town a member writes down as where they are | Members nearby | Coarse Location | Approximate location | No |
| Date of birth, nationality, stays, trips, work experience | Profile, trips | Other Data Types | Other info | No |
| Errors | Sentry, when `VITE_SENTRY_DSN` is set | Crash Data | Crash logs | Yes |
| Speed of pages, one visit in ten | Sentry, as above | Performance Data | Diagnostics | Yes |

## Not collected

- **Position of the phone.** "Near me" on the map of jobs asks for permission and
  uses the position only on the phone. It is not sent to us. The map then loads
  pictures of that area from OpenStreetMap, which sees the area and the IP address.
- **Payment data.** Nothing is sold in the app.
- **Contacts, calendar, microphone, files, health, browsing history.**
- **Statistics.** Switched off in the app.

## Check by hand

- Firebase Cloud Messaging has its own list of data. Compare it with the table when
  you fill in the forms:
  <https://firebase.google.com/docs/android/play-data-disclosure>. The page
  could not be read when this was written. The apps do not contain Firebase
  Analytics.
- "Contains ads" in Play Console: the app has no advertising network. Once paid
  promotion is sold on the web, promoted adverts of members also show in the app,
  with a label. Google counts "ads within a feed" as ads
  (<https://support.google.com/googleplay/android-developer/answer/9859455>, read
  as an excerpt), so answer Yes from then on.
