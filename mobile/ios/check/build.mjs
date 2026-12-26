/** Builds the app for the simulator: npm run app:iphone (needs a Mac with Xcode 26 or newer). Its version is that of the Android app. */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { code, name } = JSON.parse(readFileSync(here("../../../public/app/version.json"), "utf8"));
const { status } = spawnSync("xcodebuild", [
  "-project", here("../App/App.xcodeproj"), "-scheme", "App", "-configuration", "Debug", "-sdk", "iphonesimulator",
  "-destination", "generic/platform=iOS Simulator", "-derivedDataPath", here("../App/build"), "-quiet",
  "ARCHS=arm64", `MARKETING_VERSION=${name}`, `CURRENT_PROJECT_VERSION=${code}`, "CODE_SIGN_IDENTITY=-", "build-for-testing",
], { stdio: "inherit" });
process.exit(status ?? 1);
