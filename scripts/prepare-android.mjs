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
  m = m.replace("</manifest>", '    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n</manifest>');
  fs.writeFileSync(manifestPath, m);
}

const stylesPath = path.join(root, "android", "app", "src", "main", "res", "values", "styles.xml");
let s = fs.readFileSync(stylesPath, "utf8");
if (!s.includes("statusBarColor")) {
  s = s.replace(/<style name="AppTheme.NoActionBar"[^>]*>/, (t) => t + '\n        <item name="android:statusBarColor">#0a0a0a</item>\n        <item name="android:navigationBarColor">#0a0a0a</item>');
  fs.writeFileSync(stylesPath, s);
}
console.log("Android project prepared.");
