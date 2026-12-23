// Runs in CI after `cap add android`: camera permission, Firebase file, dark system bars.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const gs = path.join(root, "firebase", "google-services.json");
if (!fs.existsSync(gs)) {
  console.error("\nMissing firebase/google-services.json. Download it from the Firebase console (Project settings > Your apps > Android) and upload it into the firebase folder of this repo.\n");
  process.exit(1);
}
fs.copyFileSync(gs, path.join(root, "android", "app", "google-services.json"));

const manifestPath = path.join(root, "android", "app", "src", "main", "AndroidManifest.xml");
let m = fs.readFileSync(manifestPath, "utf8");
if (!m.includes("android.permission.CAMERA")) {
  m = m.replace("</manifest>", '    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />\n    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />\n</manifest>');
  fs.writeFileSync(manifestPath, m);
}

const stylesPath = path.join(root, "android", "app", "src", "main", "res", "values", "styles.xml");
let s = fs.readFileSync(stylesPath, "utf8");
if (!s.includes("statusBarColor")) {
  s = s.replace(/<style name="AppTheme.NoActionBar"[^>]*>/, (t) => t + '\n        <item name="android:statusBarColor">#0b0810</item>\n        <item name="android:navigationBarColor">#0b0810</item>');
  fs.writeFileSync(stylesPath, s);
}
console.log("Android project prepared.");

// The Google sign-in library must be packaged into the app, not just used to compile it.
// Without this the app crashes the moment it opens ("keeps stopping").
const varsPath = path.join(root, "android", "variables.gradle");
let v = fs.readFileSync(varsPath, "utf8");
if (!v.includes("rgcfaIncludeGoogle")) {
  v = v.replace(/ext\s*\{/, "ext {\n    rgcfaIncludeGoogle = true");
  fs.writeFileSync(varsPath, v);
}
console.log("Google sign-in library enabled.");

// Small white icon for notifications (Android needs a flat, single-colour shape).
const drawDir = path.join(root, "android", "app", "src", "main", "res", "drawable");
fs.mkdirSync(drawDir, { recursive: true });
fs.writeFileSync(path.join(drawDir, "ic_stat_log.xml"), `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFFFF" android:pathData="M12,2a10,10 0,1 0,0 20a10,10 0,1 0,0 -20zM10.2,16.6l-3.6,-3.6 1.4,-1.4 2.2,2.2 5.8,-5.8 1.4,1.4z" android:fillType="evenOdd"/>
</vector>
`);
console.log("Notification icon and alarm permissions added.");
