import {readFile,mkdir,writeFile} from 'node:fs/promises';
const root=await readFile(new URL('./index.html',import.meta.url),'utf8');
const base='https://fjaron99.github.io/arcade-hub/';
const games=[
  ['chess','Chess','Play chess against the computer or a friend. Choose legal moves, castle, promote pawns and play without signing up.'],
  ['checkers','Checkers','Play American checkers against the computer or a friend. Jump, capture and crown pieces in this free browser game.'],
  ['connect','Connect Four','Play Connect Four against the computer or a friend. Drop discs and connect four in a row for free.'],
  ['tic','Tic Tac Toe','Play Tic Tac Toe against the computer or a friend. Get three in a row in this quick, free browser game.']
];
for(const [id,name,description] of games){
  const directory=new URL('./games/'+id+'/',import.meta.url);
  await mkdir(directory,{recursive:true});
  const html=root
    .replace('<head>','<head>\n  <base href="../../">')
    .replace(/(<meta name="description" content=")[^"]*(">)/,'$1'+description+'$2')
    .replace(/(<meta property="og:title" content=")[^"]*(">)/,'$1Play '+name+' — Arcade Hub$2')
    .replace(/(<meta property="og:description" content=")[^"]*(">)/,'$1'+description+'$2')
    .replace('href="'+base+'"','href="'+base+'games/'+id+'/"')
    .replace('<title>Arcade Hub — Free Board Games</title>','<title>Play '+name+' Free — Arcade Hub</title>')
    .replace('<body>','<body data-game="'+id+'">')
    .replace('<h1>Classic board games</h1>','<h1>Play '+name+' Free</h1>');
  await writeFile(new URL('index.html',directory),html);
}
const urls=['',...games.map(([id])=>'games/'+id+'/'),'games/circuit/'];
await writeFile(new URL('./sitemap.xml',import.meta.url),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  urls.map(p=>'  <url><loc>'+base+p+'</loc></url>').join('\n')+'\n</urlset>\n');
await writeFile(new URL('./robots.txt',import.meta.url),'User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');
