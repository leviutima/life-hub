# Life Hub app

Android app in Expo. Read `AGENTS.md` before changing it: Expo changes between versions.

## Run on an emulator

```sh
cp .env.example .env.local
npm install
npm run android
```

## Build the APK

```sh
scripts/build-apk.sh ~/life-hub.apk
```

- `.env.local` holds the addresses that go inside the app. Nothing secret can go there.
- The signing key is in `~/.life-hub`, outside the repository. Android only updates an installed app when the new one has the same signature: keep a copy of that folder.
- On Windows, build from a short folder such as `E:\lh\app`. Paths over 260 characters break the native build; `scripts/short-paths.gradle` shortens the ones the compiler creates.
