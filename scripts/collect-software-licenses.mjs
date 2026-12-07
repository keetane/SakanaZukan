// Runtime packages plus Vite's generated browser preload helpers.
import { readFileSync, writeFileSync } from "node:fs";
const licenses = ["react", "react-dom", "scheduler", "three"].map(name => {
  const root = `node_modules/${name}`;
  const pkg = JSON.parse(readFileSync(`${root}/package.json`, "utf8"));
  if (pkg.license !== "MIT") throw new Error(`Review changed license: ${name}`);
  return { name, version: pkg.version, license: "MIT", text: readFileSync(`${root}/LICENSE`, "utf8") };
});
const vite=JSON.parse(readFileSync('node_modules/vite/package.json','utf8'));
if(vite.license!=='MIT')throw new Error('Review changed Vite license');
const viteCore=readFileSync('node_modules/vite/LICENSE.md','utf8').split('# Licenses of bundled dependencies')[0].trim();
licenses.push({name:'vite (browser preload helpers)',version:vite.version,license:'MIT',text:viteCore});
writeFileSync("src/data/softwareLicenses.json", JSON.stringify(licenses, null, 2) + "\n");
