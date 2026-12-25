import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

class Element {
  constructor(){this.dataset={};this.attributes={};this.children=[];this.events={};this.classList={add(){}};this.value='';this.hidden=false;}
  setAttribute(k,v){this.attributes[k]=v;}
  removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,f){this.events[k]=f;}
  append(x){this.children.push(x);}
  replaceChildren(){this.children=[];}
  focus(){}
  select(){}
  click(){return this.events.click?.();}
}
test('game interface supports solo, local play, restart and sharing',async()=>{
  const ids=['games','game-title','rules','promotion-label','share-status','board','status','mode','reset','share','share-link','promotion'];
  const elements=Object.fromEntries(ids.map(id=>[id,new Element()]));
  const links=['chess','checkers','connect','tic'].map(id=>{const e=new Element();e.dataset.game=id;return e;});
  const callbacks=new Map();let nextTimer=0, copied='';
  const originals={};
  for(const k of ['document','window','location','navigator','setTimeout','clearTimeout'])originals[k]=Object.getOwnPropertyDescriptor(globalThis,k);
  const install=(k,v)=>Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
  install('document',{body:{dataset:{}},baseURI:'https://example.org/arcade/',getElementById:id=>elements[id],
    createElement:()=>new Element(),querySelectorAll:()=>links});
  install('window',{addEventListener(){}});
  install('location',{href:'https://example.org/arcade/'});
  install('navigator',{clipboard:{async writeText(s){copied=s;}}});
  install('setTimeout',f=>{callbacks.set(++nextTimer,f);return nextTimer;});
  install('clearTimeout',id=>callbacks.delete(id));
  try{
    await import('./app.js');
    assert.equal(elements['game-title'].textContent,'Tic Tac Toe');
    elements.board.children[0].click();
    assert.match(elements.status.textContent,/thinking/);
    const [id,run]=callbacks.entries().next().value;callbacks.delete(id);run();
    assert.equal(elements.status.textContent,'X to move');
    assert.equal(elements.board.children.filter(e=>e.textContent==='O').length,1);
    elements.board.children[1].click();
    elements.reset.click();assert.equal(callbacks.size,0);
    elements.mode.events.change({target:{value:'local'}});
    elements.board.children[0].click();
    assert.equal(elements.status.textContent,'O to move');
    await elements.share.click();assert.equal(copied,'https://example.org/arcade/games/tic/');
  }finally{
    for(const [k,d] of Object.entries(originals)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
  }
});
test('published game pages link to assets and have distinct titles',async()=>{
  const root=await readFile(new URL('./index.html',import.meta.url),'utf8');
  for(const id of ['chess','checkers','connect','tic']){
    const page=await readFile(new URL('./games/'+id+'/index.html',import.meta.url),'utf8');
    assert.match(root,new RegExp('href="./games/'+id+'/"'));
    assert.ok(page.includes('data-game="'+id+'"')&&page.includes('<base href="../../">'));
    assert.ok(page.includes('/games/'+id+'/"'));
    assert.notEqual(page.match(/<title>(.*?)<\/title>/)?.[1],root.match(/<title>(.*?)<\/title>/)?.[1]);
  }
});
