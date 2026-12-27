# Life Hub app

Android app in Expo. Read `AGENTS.md` before changing it: Expo changes between versions.

## Run on an emulator

```sh
cp .env.example .env.local
npm install
npm run android
```

## Updates

Whatever enters `main` reaches the phone by itself: the app looks for it when it opens and uses it the next time. It only accepts updates signed by the key of `certs/certificate.pem`.

A change in the native part (a new native library, a permission, an icon, an Expo upgrade) needs a new APK. `npm run native:check` fails in CI when that happens:

1. Raise `version` and `versionCode` in `app.json` and run `npm run native:record`.
2. Merge, build the APK and publish it with `scripts/publish-apk.sh life-hub.apk user@server`. The app offers to install it.

## Build the APK

```sh
scripts/build-apk.sh ~/life-hub.apk
```

- `.env.local` holds the addresses that go inside the APK. Nothing secret can go there. Updates get them from the server.
- The signing keys are in `~/.life-hub`, outside the repository: `release.keystore` for the APK and `update-key.pem` for the updates. Android only updates an installed app when the new one has the same signature: keep a copy of that folder.
- On Windows, build from a short folder such as `E:\lh\app`. Paths over 260 characters break the native build; `scripts/short-paths.gradle` shortens the ones the compiler creates.
