import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
const files=new Map([["/","index.html"],...["index.html","privacy.html","style.css","app.js","game-core.js","bot.js","ads-config.js","ads.js","ads.css","sitemap.xml","robots.txt"].map(f=>["/"+f,f]),
  ...["chess","checkers","connect","tic"].map(g=>["/games/"+g+"/","games/"+g+"/index.html"])]);
const types={html:"text/html",css:"text/css",js:"text/javascript",xml:"application/xml",txt:"text/plain"};
createServer(async(req,res)=>{
  const file=files.get(new URL(req.url,"http://localhost").pathname);
  if(!file||req.method!=="GET"){res.writeHead(404).end();return;}
  try{const data=await readFile(file);res.writeHead(200,{"Content-Type":types[file.split(".").pop()]+"; charset=utf-8","X-Content-Type-Options":"nosniff"});res.end(data);}
  catch{res.writeHead(500).end();}
}).listen(Number(process.env.PORT)||4173,"127.0.0.1",()=>console.log("Arcade Hub is listening on loopback."));
