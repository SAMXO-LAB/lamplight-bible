# The Bible Comet phone apps

The same code as the website, built a second way and packed with [Capacitor](https://capacitorjs.com) as `com.biblecomet.app`:
`android` for Android and `ios` for iPhone. The pages come from `src/`.

## What is inside the app, and what is not

| Inside, works without internet | Fetched from www.biblecomet.com |
| --- | --- |
| All pages, stories, chapter films, music, pictures | Recorded narrator voices (`public/voices/v1`) |
| KJV, BSB and WEB, with search | The other world languages (`public/texts/world`), kept on the phone once read |
| The 12 Indian languages | Sign-in and sync (Supabase) |

## Two builds, one codebase

`NEXT_PUBLIC_APP=1` turns on the app build in `next.config.ts` (a static export). Files named `*.web.ts(x)` exist only on the
website and `*.app.ts(x)` only in the app; everything else is shared. Next's own metadata files (`sitemap.ts`, `robots.ts`,
`manifest.ts`, `opengraph-image.tsx`) must keep their plain names. In code, `IN_APP` from `src/lib/app/env.ts` tells the two apart.

## How the app looks

`src/app/layout.app.tsx` frames every screen: a bar on top (`AppBar`), five tabs (`AppTabs`) and the screen between them.
The names of the screens, the tabs and what Back does are in `src/lib/app/nav.ts`; the screens are in `src/components/app`,
made of the few parts in `ui.tsx`. Pages shared with the website are trimmed with `app:` classes, such as `app:hidden`, which
only work in the app. The rules for the app's look are at the end of `src/app/globals.css`.

`public/app/stories` holds one picture for each story, taken from the chapter films. A new story needs one (1024 × 640, .webp).

## iPhone

`html[data-ios]`, set before the first paint, turns on the look of Apple's own apps (the end of `src/app/globals.css`, and `ios:`
classes). On iOS 26 and newer the bars are Apple's real ones, made of Liquid Glass: `BarsPlugin.swift` draws what
`src/lib/app/glass.ts` reads from the pages' own bars, by their `data-symbol`. In code, use `onIphone` and `useIphone`.

```sh
npm run app:web && npx cap sync ios
npm run app:iphone                     # builds for the simulator (needs a Mac with Xcode 26 or newer)
node mobile/ios/check/run.mjs          # walks through the app; pictures and a report in mobile/ios/check/out
```

Without a Mac: a pull request that touches the app does all of this on GitHub (`.github/workflows/iphone.yml`). For the check,
`check/add.mjs` puts a script inside the app that visits every kind of page, and `App/Taps` then uses it with real taps.

An iPhone gets its updates from the App Store, so the app never offers them itself. Apple asks for its own sign-in wherever
Google's is offered; until that is there, the iPhone app signs in by email only.

## Building for Android

Needs JDK 21, the Android SDK (platform 37) and, for the Capacitor command line, Node 24 or newer.

```sh
npm run app:web       # the pages, into /out (about 90 seconds)
npm run app:sync      # copies them into mobile/android
cd mobile/android
./gradlew assembleDebug     # an .apk to try on a phone
./gradlew bundleRelease     # the .aab for the Play Store
```

## Updates on Android

The app installs its own updates: `src/lib/app/update.ts` sees a newer number in `public/app/version.json`, and `UpdatesPlugin.java`
downloads the file from the website and hands it to Android, which takes it only when it is signed with the same key. The phone asks
once to allow this. `.github/workflows/android.yml` tries a whole update on simulated phones (`mobile/android/check`).

Google Play forbids this. A build for the Play Store has to go without `UpdatesPlugin`, `UpdatesReceiver` and their two permissions.

## A new Android version

`public/app/version.json` numbers the Android build and tells installed apps (1.3 and later) that a newer one is out.

1. In a pull request, raise `code` and `name`, and write what is new in `news`, one short line each.
2. Build and sign the .apk, always with the same key, or phones refuse the update.
3. Put it at `public/app/bible-comet.apk`, in place of the one before.
4. Merge the pull request. Once the website is live, apps show "Update available" on the home screen and under You.

Each version adds about 73 MB to the repository's history, and GitHub refuses a file over 100 MB. `/app/android` on the website leads
to the file, so it can move (to a GitHub release, for example) by changing only that redirect in `next.config.ts`. Once the app is on
the Play Store, point it to the store page, because Google does not allow Play apps to update themselves any other way.

## Signing for the Play Store

`bundleRelease` signs the file when these are set, and leaves it unsigned otherwise. Never commit the key or its passwords.

```
BIBLE_COMET_KEYSTORE            path of the upload key (.jks)
BIBLE_COMET_KEYSTORE_PASSWORD
BIBLE_COMET_KEY_ALIAS
BIBLE_COMET_KEY_PASSWORD
```

For biblecomet.com links to open in the app, put the SHA-256 fingerprint that the Play Console shows under App signing in the
website's `ANDROID_SHA256_CERT_FINGERPRINTS` setting on Vercel.

## Signing in

Google does not allow its sign-in page inside an app, so it opens in the phone's browser and comes back through
`com.biblecomet.app://auth/callback`. That address must be listed in Supabase under Authentication, URL configuration,
Redirect URLs, as `com.biblecomet.app://auth/callback**`.

## Icons

The burgundy cover is in `mobile/icon`, in layers. `node scripts/app-icons.mjs` draws the icons and opening pictures of both apps from
it. On the iPhone that is `AppIcon.icon`, the layers from which iOS makes the glass, dark and tinted icons. On Android the notification
icon and the one-colour icon are `res/drawable/ic_notification.xml` and `ic_monochrome.xml`.

Each theme has the icon in its own colours (`mobile/icon/themes.json`). `AppIconPlugin` turns the right one on when the person leaves
the app; an iPhone does it a moment after the theme changed, and says so. A new theme needs its colours there, its name in both
`AppIconPlugin`s, an `<activity-alias>` in `AndroidManifest.xml` and its `.icon` in the Xcode project.
