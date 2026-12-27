#!/usr/bin/env bash
# Downloads the newest ready-made sd-cli for Linux into this folder, as the steps on the site say. Used by "Check the run steps".
set -euo pipefail
curl -fsS "https://api.github.com/repos/leejet/stable-diffusion.cpp/releases?per_page=10" > releases.json
node -e '
  const all = JSON.parse(require("fs").readFileSync("releases.json", "utf8"));
  for (const r of all.slice(0, 3)) console.error(r.tag_name, r.assets.map((a) => a.name).join(" "));
  const file = all.flatMap((r) => r.assets).find((a) => /linux.*x86_64.*\.zip$/i.test(a.name) && !/vulkan|rocm|cuda|sycl/i.test(a.name));
  if (!file) throw new Error("No ready-made file for Linux");
  console.log(file.browser_download_url);' > address.txt
curl -fsSL "$(cat address.txt)" -o sd.zip
mkdir sd-files && unzip -oq sd.zip -d sd-files
found=$(find sd-files -name sd-cli -type f | head -1)
[ -n "$found" ] || { echo "The download holds no sd-cli:"; find sd-files -type f; exit 1; }
cp -r "$(dirname "$found")"/. .
chmod +x sd-cli
