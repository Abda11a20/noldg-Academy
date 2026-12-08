import { execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mobileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const androidDir = path.join(mobileDir, "android");

const TARGETS = {
  debug: {
    gradleTask: "assembleDebug",
    artifactDir: ["app", "build", "outputs", "apk", "debug"],
    ext: ".apk",
    outFile: "noldg-academy-debug.apk",
    playStoreMode: "false",
    requireProdApi: false,
  },
  release: {
    gradleTask: "assembleRelease",
    artifactDir: ["app", "build", "outputs", "apk", "release"],
    ext: ".apk",
    outFile: "noldg-academy-release.apk",
    playStoreMode: "false",
    requireProdApi: false,
  },
  "play-apk": {
    gradleTask: "assembleDebug",
    artifactDir: ["app", "build", "outputs", "apk", "debug"],
    ext: ".apk",
    outFile: "noldg-academy-play-test.apk",
    playStoreMode: "true",
    requireProdApi: false,
  },
  "play-aab": {
    gradleTask: "bundleRelease",
    artifactDir: ["app", "build", "outputs", "bundle", "release"],
    ext: ".aab",
    outFile: "noldg-academy-play.aab",
    playStoreMode: "true",
    requireProdApi: true,
  },
};

const rawTarget = process.argv[2] || "debug";
const target = TARGETS[rawTarget];
if (!target) {
  throw new Error(
    `Unknown build target "${rawTarget}". Use one of: ${Object.keys(TARGETS).join(", ")}.`,
  );
}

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

function hasReleaseSigningConfigured() {
  if (fs.existsSync(path.join(androidDir, "keystore.properties"))) return true;
  return Boolean(
    process.env.NOLDG_KEYSTORE_PATH &&
    process.env.NOLDG_KEYSTORE_PASSWORD &&
    process.env.NOLDG_KEY_ALIAS &&
    process.env.NOLDG_KEY_PASSWORD,
  );
}

const javaHome = detectJavaHome();
const androidSdk = detectAndroidSdk();
if (!javaHome) throw new Error("JAVA_HOME not found. Install JDK 21 and set JAVA_HOME.");
if (!androidSdk) {
  throw new Error("Android SDK not found. Install Android SDK and set ANDROID_HOME.");
}

const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  ANDROID_HOME: androidSdk,
  ANDROID_SDK_ROOT: androidSdk,
  VITE_PLAY_STORE_MODE: process.env.VITE_PLAY_STORE_MODE || target.playStoreMode,
  NOLDG_REQUIRE_PROD_API: target.requireProdApi ? "true" : "false",
  PATH: `${path.join(javaHome, "bin")}${path.delimiter}${path.join(androidSdk, "platform-tools")}${path.delimiter}${process.env.PATH || ""}`,
};

const isSignedRelease = hasReleaseSigningConfigured();
if ((rawTarget === "release" || rawTarget === "play-aab") && !isSignedRelease) {
  console.warn(
    "[noldg-mobile] WARNING: No release keystore configured (mobile/android/keystore.properties or NOLDG_KEYSTORE_* env vars). Building an UNSIGNED release artifact for local verification only — sign it before uploading to Google Play Console.",
  );
}

execSync("node scripts/build-native-web.mjs", { cwd: mobileDir, stdio: "inherit", env });
execSync("npx cap sync android", { cwd: mobileDir, stdio: "inherit", env });

const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
console.log(`[noldg-mobile] Running Gradle ${target.gradleTask} (target=${rawTarget})...`);
execSync(`${gradlew} ${target.gradleTask}`, { cwd: androidDir, stdio: "inherit", env });

const artifactDir = path.join(androidDir, ...target.artifactDir);
const artifactFile = fs.readdirSync(artifactDir).find((name) => name.endsWith(target.ext));
if (!artifactFile) throw new Error(`No ${target.ext} found in ${artifactDir}`);

const srcArtifact = path.join(artifactDir, artifactFile);
const outDir = path.join(mobileDir, "output");
fs.mkdirSync(outDir, { recursive: true });
const outArtifact = path.join(outDir, target.outFile);
fs.copyFileSync(srcArtifact, outArtifact);

const bytes = fs.readFileSync(outArtifact);
const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
console.log(`[noldg-mobile] Artifact ready: ${outArtifact}`);
console.log(
  `[noldg-mobile] Size: ${(bytes.length / (1024 * 1024)).toFixed(2)} MB | Signed: ${
    rawTarget === "debug" || rawTarget === "play-apk"
      ? "debug-key"
      : isSignedRelease
        ? "release-key"
        : "UNSIGNED"
  } | PlayStoreMode: ${env.VITE_PLAY_STORE_MODE} | SHA-256: ${sha256}`,
);
