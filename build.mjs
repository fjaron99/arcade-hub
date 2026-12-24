import {mkdir,copyFile} from "node:fs/promises";
const files=["index.html","style.css","app.js","game-core.js","ads-config.js","ads.js","ads.css"];
await mkdir("dist",{recursive:true});
await Promise.all(files.map(f=>copyFile(f,"dist/"+f)));
console.log("Built static site in dist/.");
