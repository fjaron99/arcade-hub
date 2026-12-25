import "./generate-pages.mjs";
import {mkdir,copyFile,cp} from "node:fs/promises";
const files=["index.html","privacy.html","style.css","app.js","game-core.js","bot.js","ads-config.js","ads.js","ads.css","sitemap.xml","robots.txt"];
await mkdir("dist",{recursive:true});
await Promise.all(files.map(f=>copyFile(f,"dist/"+f)));
await cp("games","dist/games",{recursive:true});
console.log("Built static site in dist/.");
