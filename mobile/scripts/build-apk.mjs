import { execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mobileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const androidDir = path.join(mobileDir, "android");
const mode = process.argv[2] === "release" ? "release" : "debug";

function detectJavaHome() {
  if (process.env.JAVA_HOME && fs.existsSync(process.env.JAVA_HOME)) return process.env.JAVA_HOME;
  const candidates = [
    "C:\\Program Files\\Eclipse Adoptium",
    "C:\\Program Files\\Java",
    "C:\\Program Files\\Android\\Android Studio\\jbr",
  ];
  for (const base of candidates) {
    if (!fs.existsSync(base)) continue;
    if (fs.existsSync(path.join(base, "bin", "java.exe"))) return base;
    for (const entry of fs.readdirSync(base)) {
      const full = path.join(base, entry);
      if (fs.existsSync(path.join(full, "bin", "java.exe"))) return full;
    }
  }
  return undefined;
}

function detectAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Android", "Sdk") : undefined,
    "C:\\Android\\Sdk",
  ].filter(Boolean);
  return candidates.find((dir) => fs.existsSync(dir));
}

const javaHome = detectJavaHome();
const androidSdk = detectAndroidSdk();
if (!javaHome) throw new Error("JAVA_HOME not found. Install JDK 21 and set JAVA_HOME.");
if (!androidSdk)
  throw new Error("Android SDK not found. Install Android SDK and set ANDROID_HOME.");

const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  ANDROID_HOME: androidSdk,
  ANDROID_SDK_ROOT: androidSdk,
  PATH: `${path.join(javaHome, "bin")}${path.delimiter}${path.join(androidSdk, "platform-tools")}${path.delimiter}${process.env.PATH || ""}`,
};

execSync("node scripts/build-native-web.mjs", { cwd: mobileDir, stdio: "inherit", env });
execSync("npx cap sync android", { cwd: mobileDir, stdio: "inherit", env });

const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
const task = mode === "release" ? "assembleRelease" : "assembleDebug";
console.log(`[noldg-mobile] Running Gradle ${task}...`);
execSync(`${gradlew} ${task}`, { cwd: androidDir, stdio: "inherit", env });

const apkDir = path.join(androidDir, "app", "build", "outputs", "apk", mode);
const apkFile = fs.readdirSync(apkDir).find((name) => name.endsWith(".apk"));
if (!apkFile) throw new Error(`No APK found in ${apkDir}`);

const srcApk = path.join(apkDir, apkFile);
const outDir = path.join(mobileDir, "output");
fs.mkdirSync(outDir, { recursive: true });
const outApk = path.join(outDir, `noldg-academy-${mode}.apk`);
fs.copyFileSync(srcApk, outApk);

const bytes = fs.readFileSync(outApk);
const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
console.log(`[noldg-mobile] APK ready: ${outApk}`);
console.log(
  `[noldg-mobile] Size: ${(bytes.length / (1024 * 1024)).toFixed(2)} MB | SHA-256: ${sha256}`,
);
