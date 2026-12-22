# Grind log: setup guide

You will: create a Firebase project, connect the app, deploy the database rules, let GitHub build the APK, then share it. Everything here runs on free plans, no card needed.
Time: about 45 minutes the first time. The app was not built on the machine that wrote it, so expect to fix a small thing or two on the first run.

Package name used everywhere: `app.grindlog.app`
Signing key SHA-1 (already in this project): `52:63:01:3A:B9:62:8D:B5:DF:68:83:D2:C6:12:E8:4D:1E:C2:EE:27`

## 1. Firebase project
1. Go to https://console.firebase.google.com and create a project (any name). Skip Google Analytics.
2. Build > Authentication > Get started > Sign-in method > turn on **Google**, choose a support email, save.
3. Build > Firestore Database > Create database > location **asia-south1 (Mumbai)** > production mode.

## 2. Connect the app
1. Project settings > Your apps > add an **Android** app. Package name `app.grindlog.app`, and paste the SHA-1 above. Download `google-services.json` and put it in the `firebase` folder of this project.
2. Add a **Web** app in the same place. Copy its `firebaseConfig` values into `src/firebase-config.js`.
3. Authentication > Settings > Authorized domains is fine as it is.

## 3. Deploy the database rules (Google Cloud Shell, free)
1. Open https://shell.cloud.google.com and upload this project folder (or the zip, then `unzip`).
2. In the folder run:
```
npm i -g firebase-tools
firebase login --no-localhost
firebase use YOUR-FIREBASE-PROJECT-ID
firebase deploy --only firestore:rules
```
Or skip this: in the Firebase console open Firestore > Rules, paste the contents of `firestore.rules`, and Publish.

## 4. Build the APK on GitHub
1. Create a **private** GitHub repository (private matters: the signing key is inside).
2. Upload everything in this folder, including the hidden `.github` folder and `firebase/google-services.json`. Dragging the folder into the GitHub web page from a computer works. Do not upload `node_modules`.
3. Open the **Actions** tab > **Build APK** > Run workflow. After about 8 minutes, open the finished run and download **grind-log-apk**. Unzip it to get `app-debug.apk`.

## 5. Share it
Send `app-debug.apk` to friends (WhatsApp, Drive). They open it and allow "Install unknown apps" for that app when Android asks, then sign in with Google. Everyone gets their own private data and their own setup questions.

## If something fails
- **Google sign-in says error 10 or "developer error"**: the SHA-1 or package name in the Firebase Android app does not match the ones above. Fix them, download `google-services.json` again, and rebuild.
- **Action fails with "Missing firebase/google-services.json"**: the file did not get uploaded.

## Notes
- This is a debug-signed APK for sharing directly. Publishing on the Play Store would need a proper release key and more setup.
- Local preview: `npm install && npm run dev` opens the app in a browser with Google popup sign-in.
