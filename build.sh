#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="${ROOT_DIR}/dist"

echo "Syncing SFEThemes bootstrap and mirroring shared files to Firefox..."
node -e '
const fs = require("fs");
const path = require("path");
const root = process.argv[1];
const themesSrc = fs.readFileSync(path.join(root, "chrome/themes.js"), "utf8").trim();
const startTag = "/* @sfe-themes-start */";
const endTag = "/* @sfe-themes-end */";

for (const rel of ["chrome/content.js", "chrome/page-script.js"]) {
  const full = path.join(root, rel);
  const src = fs.readFileSync(full, "utf8");
  const sIdx = src.indexOf(startTag);
  const eIdx = src.indexOf(endTag);
  if (sIdx === -1 || eIdx === -1 || eIdx < sIdx) {
    throw new Error("Missing @sfe-themes markers in " + rel);
  }
  const updated = src.slice(0, sIdx) + startTag + "\n" + themesSrc + "\n  " + src.slice(eIdx);
  fs.writeFileSync(full, updated, "utf8");
}

for (const f of ["themes.js", "content.js", "page-script.js", "popup.html", "popup.js", "uploader.html", "uploader.js", "background.js", "loading-intercept.css"]) {
  fs.copyFileSync(path.join(root, "chrome", f), path.join(root, "firefox", f));
}
' "${ROOT_DIR}"

mkdir -p "${DIST_DIR}"

echo "Packaging Chrome extension..."
(cd "${ROOT_DIR}/chrome" && zip -r -FS "${DIST_DIR}/salesforce-enhancer-chrome.zip" . -x "*.DS_Store*" -x "__MACOSX*")

echo "Packaging Firefox extension..."
(cd "${ROOT_DIR}/firefox" && zip -r -FS "${DIST_DIR}/salesforce-enhancer-firefox.zip" . -x "*.DS_Store*" -x "__MACOSX*")

echo "Build complete. Artifacts written to ${DIST_DIR}:"
ls -lh "${DIST_DIR}"
