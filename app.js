import {chessStart,chessMoves,chessPlay,chessStatus,connectStart,connectPlay,lineWinner,ticStart,ticPlay,checkersStart,checkersMoves,checkersPlay} from './game-core.js';
import {chooseBotMove,playBotMove} from './bot.js';
const $=id=>document.getElementById(id);
const games={
  chess:{name:'Chess',rules:'Select a piece, then a highlighted square. Choose a promotion piece when needed.',start:chessStart},
  checkers:{name:'Checkers',rules:'American checkers. Captures are mandatory. Continue jumping when another capture is available.',start:checkersStart},
  connect:{name:'Connect Four',rules:'Choose a column to drop a disc. Connect four in a line to win.',start:connectStart},
  tic:{name:'Tic Tac Toe',rules:'Take turns placing X and O. Three in a row wins.',start:ticStart}
};
const glyph={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
let game='tic',state,selected=null,finished=false,thinking=false,timer=null;
let mode='solo';
function nameSquare(i){return 'abcdefgh'[i&7]+(8-(i>>3));}
function botTurn(){return mode==='solo' && (state.turn==='b'||state.turn==='O');}
function gameFromUrl(){
  const id=new URL(location.href).searchParams.get('game');
  const fallback=document.body.dataset.game;
  return Object.hasOwn(games,id)?id:Object.hasOwn(games,fallback)?fallback:'tic';
}
function begin(id){
  clearTimeout(timer);game=id;state=games[id].start();selected=null;finished=false;thinking=false;
  $('game-title').textContent=games[id].name;$('rules').textContent=games[id].rules;
  $('promotion-label').hidden=id!=='chess';
  document.querySelectorAll('nav [data-game]').forEach(b=>{
    if(b.dataset.game===id)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  $('share-status').textContent='';
  render();
}
window.addEventListener('popstate',()=>begin(gameFromUrl()));
function moves(){return game==='chess'?chessMoves(state):game==='checkers'?checkersMoves(state):[];}
function render(){
  const board=$('board');board.replaceChildren();board.className=game==='tic'?'s3':game==='connect'?'s7':'s8';
  const legal=moves();
  let result=null,label='';
  if(game==='chess'){
    const status=chessStatus(state);
    if(status==='Checkmate'){result=(state.turn==='w'?'Black':'White')+' wins by checkmate';finished=true;}
    else if(status==='Stalemate'||status.startsWith('Draw')){result=status;finished=true;}
    label=(state.turn==='w'?'White':'Black')+' to move'+(status==='Check'?' · Check':'');
  }else if(game==='checkers'){
    if(!legal.length){result=(state.turn==='w'?'Black':'White')+' wins';finished=true;}
    label=(state.turn==='w'?'White':'Black')+' to move'+(state.forced!==null?' · Continue jumping':'');
  }else{
    result=game==='tic'?lineWinner(state.board,3,3,3):lineWinner(state.board,6,7,4);
    if(result){finished=true;result=result==='Draw'?'Draw':result+' wins';}
    label=state.turn+' to move';
  }
  $('status').textContent=result||(thinking?'Computer is thinking…':label);
  state.board.forEach((p,i)=>{
    const b=document.createElement('button');b.type='button';
    if(game==='chess'||game==='checkers'){
      const dark=((i>>3)+(i&7))%2===1;b.className=dark?'dark':'light';
      if(i===selected)b.classList.add('selected');
      if(legal.some(m=>m.from===selected&&m.to===i))b.classList.add('legal');
      if(game==='chess'&&p){b.textContent=glyph[p];b.classList.add(p===p.toUpperCase()?'piece-w':'piece-b');}
      if(game==='checkers'&&p){b.textContent=p===p.toUpperCase()?'♛':'●';b.classList.add(p.toLowerCase()==='w'?'piece-w':'piece-b');}
      b.setAttribute('aria-label',nameSquare(i)+(p?' '+p:' empty'));
    }else if(game==='connect'){
      const disc=document.createElement('span');disc.className='disc'+(p==='X'?' red':p==='O'?' yellow':'');b.append(disc);
      b.setAttribute('aria-label','Column '+(i%7+1)+(p?', '+p:''));
      b.disabled=!!state.board[i%7];
    }else{
      b.textContent=p||'';b.setAttribute('aria-label','Square '+(i+1)+(p?', '+p:' empty'));
    }
    b.disabled=b.disabled||finished||thinking||(game==='tic'&&!!p);
    b.addEventListener('click',()=>choose(i));board.append(b);
  });
}
function scheduleBot(){
  if(finished||!botTurn())return;
  thinking=true;render();
  timer=setTimeout(()=>{
    const move=chooseBotMove(game,state);
    if(move===null){thinking=false;render();return;}
    state=playBotMove(game,state,move);selected=null;thinking=false;render();scheduleBot();
  },180);
}
function choose(i){
  if(finished||thinking||botTurn())return;
  let moved=false;
  if(game==='tic'){if(!state.board[i]){state=ticPlay(state,i);moved=true;}}
  else if(game==='connect'){
    try{state=connectPlay(state,i%7);moved=true;}catch{$('status').textContent='Column is full.';return;}
  }else{
    const legal=moves(),candidates=legal.filter(m=>m.from===selected&&m.to===i);
    if(candidates.length){
      const m=candidates.find(x=>!x.promotion||x.promotion===$('promotion').value)||candidates[0];
      state=game==='chess'?chessPlay(state,m):checkersPlay(state,m);
      selected=game==='checkers'?state.forced:null;moved=true;
    }else if(legal.some(m=>m.from===i))selected=i;
    else if(state.forced===null||state.forced===undefined)selected=null;
  }
  render();if(moved)scheduleBot();
}
$('mode').addEventListener('change',e=>{mode=e.target.value;begin(game);});
$('reset').addEventListener('click',()=>begin(game));
$('share').addEventListener('click',async()=>{
  const url=new URL('./games/'+game+'/',document.baseURI);
  const text='Play '+games[game].name+' on Arcade Hub';
  try{
    if(navigator.share){await navigator.share({title:text,url:url.href});$('share-status').textContent='Shared.';return;}
    if(navigator.clipboard){await navigator.clipboard.writeText(url.href);$('share-status').textContent='Game link copied.';return;}
  }catch(e){if(e.name==='AbortError')return;}
  const input=$('share-link');input.value=url.href;input.hidden=false;input.focus();input.select();
  $('share-status').textContent='Copy this game link.';
});
begin(gameFromUrl());
