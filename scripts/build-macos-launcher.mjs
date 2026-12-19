import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  readdirSync, statSync, renameSync, rmdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

if (process.platform !== "darwin") throw new Error("macOS専用のビルドです。");
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const targetApp = join(root, "Typing Fishing.app");
const stage = mkdtempSync(join(root, ".photo-launcher-stage-build-"));
const app = join(stage, "Typing Fishing.app");
const resources = join(app, "Contents", "Resources");
const executable = join(app, "Contents", "MacOS", "TypingFishingLauncher");
const icons = join(root, "public", "assets", "icons");
const working = mkdtempSync(join(tmpdir(), "typing-fishing-launcher-build-"));
const compilerOptions = [
  "-module-cache-path",
  join(working, "module-cache"),
  "-target",
  `${process.arch === "arm64" ? "arm64" : "x86_64"}-apple-macosx13.0`,
];
const run = (file, args) =>
  execFileSync(file, args, { cwd: root, stdio: "inherit" });
// Never replace an unrelated application bundle bearing the same filename.
if (existsSync(targetApp)) {
  const plist = execFileSync(
    "/usr/bin/plutil",
    [
      "-extract",
      "CFBundleIdentifier",
      "raw",
      "-o",
      "-",
      join(targetApp, "Contents", "Info.plist"),
    ],
    { encoding: "utf8" },
  ).trim();
  if (plist !== "local.typingfishing.launcher")
    throw new Error("同名の別アプリがあるため中止しました。");
}
mkdirSync(dirname(executable), { recursive: true });
mkdirSync(resources, { recursive: true });
const iconTool = join(working, "create-icon");
run("/usr/bin/swiftc", [
  ...compilerOptions,
  join(root, "scripts", "prepare-app-icon.swift"),
  "-o",
  iconTool,
]);
run(iconTool, [join(root,"docs/source-assets/fishing-icon-pixel.png"), icons, join(working, "Fishing.iconset")]);
run(process.execPath, [join(root,"scripts/generate-notices.mjs")]);
run(process.execPath, [
  join(root, "node_modules", "vite", "bin", "vite.js"),
  "build",
]);
run(process.execPath, [join(root,"scripts/check-publication.mjs")]);
run("/usr/bin/swiftc", [
  ...compilerOptions,
  "-O",
  join(root, "macos", "Launcher.swift"),
  "-o",
  executable,
]);
cpSync(join(icons, "Fishing.icns"), join(resources, "Fishing.icns"));
cpSync(join(root, "dist"), join(resources, "web"), { recursive: true });
cpSync(join(root, "macos", "server.mjs"), join(resources, "server.mjs"));
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const version = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
).version;
writeFileSync(
  join(app, "Contents", "Info.plist"),
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Sashimi</string>
<key>CFBundleDisplayName</key><string>さなかずかん</string>
<key>CFBundleIdentifier</key><string>local.typingfishing.launcher</string>
<key>CFBundleExecutable</key><string>TypingFishingLauncher</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>${escape(version)}</string>
<key>CFBundleVersion</key><string>${Math.floor(Date.now() / 1000)}</string>
<key>CFBundleIconFile</key><string>Fishing.icns</string>
<key>CFBundleDevelopmentRegion</key><string>ja</string>
<key>CFBundleLocalizations</key><array><string>ja</string><string>en</string></array>
<key>NSPrincipalClass</key><string>NSApplication</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSMultipleInstancesProhibited</key><true/>
<key>NSHighResolutionCapable</key><true/>
<key>TypingFishingNodePath</key><string>${escape(process.execPath)}</string>
</dict></plist>\n`,
);
for (const [language, name] of [['ja', 'さなかずかん'], ['en', 'Sashimi']]) {
  const directory = join(resources, `${language}.lproj`);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'InfoPlist.strings'), `"CFBundleName" = "${name}";\n"CFBundleDisplayName" = "${name}";\n`);
}
writeFileSync(join(app, "Contents", "PkgInfo"), "APPL????");
run("/usr/bin/plutil", ["-lint", join(app, "Contents", "Info.plist")]);
run("/usr/bin/codesign", ["--force", "--sign", "-", app]);
run("/usr/bin/codesign", ["--verify", "--deep", "--strict", app]);
const walk = dir => readdirSync(dir).flatMap(name => {const p=join(dir,name);return statSync(p).isDirectory()?walk(p):[p];});
const digest = path => createHash("sha256").update(readFileSync(path)).digest("hex");
const dist=join(root,"dist"),files=walk(dist);
for(const file of files){const relative=file.slice(dist.length+1);if(digest(file)!==digest(join(resources,"web",relative)))throw Error("Bundled web differs: "+relative);}
const backups=join(root,".launcher-backups"),stamp=new Date().toISOString().replace(/[:.]/g,"-");
mkdirSync(backups,{recursive:true});
const backup=existsSync(targetApp)?join(backups,`Typing Fishing.before-launcher-icon-${stamp}.app`):null;
if(backup)renameSync(targetApp,backup);
try{renameSync(app,targetApp);}catch(error){if(backup)renameSync(backup,targetApp);throw error;}
rmdirSync(stage);
run(iconTool,["--apply-folder",join(icons,"Fishing.icns"),root]);
writeFileSync(join(root,"docs/source-assets/bundle-launcher-icon-verification.json"),JSON.stringify({checkedAt:new Date().toISOString(),filesCompared:files.length,allHashesMatch:true,iconSha256:digest(join(icons,"Fishing.icns")),bundleIconSha256:digest(join(targetApp,"Contents/Resources/Fishing.icns")),entry:readFileSync(join(dist,"index.html"),"utf8").match(/assets\/index-[^" ]+\.js/)?.[0],backup:backup?.slice(root.length+1),codesign:"ad-hoc verified",window:"normal launch has no informational window; smoke-test verification reported separately"},null,2)+"\n");
console.log(`Launcher created: ${targetApp}; ${files.length} web files verified; previous app: ${backup??"none"}`);
