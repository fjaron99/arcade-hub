import {chessStart,chessMoves,chessPlay,chessStatus,connectStart,connectPlay,lineWinner,ticStart,ticPlay,checkersStart,checkersMoves,checkersPlay} from "./game-core.js";
const $=id=>document.getElementById(id);
const games={
  chess:{name:"Chess",rules:"Select a piece, then a highlighted square. Choose a promotion piece when needed.",start:chessStart},
  checkers:{name:"Checkers",rules:"American checkers. Captures are mandatory. Continue jumping when another capture is available.",start:checkersStart},
  connect:{name:"Connect Four",rules:"Choose a column to drop a disc. Connect four in a line to win.",start:connectStart},
  tic:{name:"Tic Tac Toe",rules:"Take turns placing X and O. Three in a row wins.",start:ticStart}
};
const glyph={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
let game="tic",state,selected=null,finished=false;
function nameSquare(i){return "abcdefgh"[i&7]+(8-(i>>3));}
function begin(id){game=id;state=games[id].start();selected=null;finished=false;
  $("game-title").textContent=games[id].name;$("rules").textContent=games[id].rules;
  $("promotion-label").hidden=id!=="chess";
  document.querySelectorAll("[data-game]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.game===id)));
  render();
}
for(const [id,g] of Object.entries(games)){
  const b=document.createElement("button");b.type="button";b.dataset.game=id;b.textContent=g.name;
  b.addEventListener("click",()=>begin(id));$("games").append(b);
}
function moves(){return game==="chess"?chessMoves(state):game==="checkers"?checkersMoves(state):[];}
function render(){
  const board=$("board");board.replaceChildren();board.className=game==="tic"?"s3":game==="connect"?"s7":"s8";
  const legal=moves();
  let result=null, label="";
  if(game==="chess"){
    const status=chessStatus(state);
    if(status==="Checkmate"){result=(state.turn==="w"?"Black":"White")+" wins by checkmate";finished=true;}
    else if(status==="Stalemate"||status.startsWith("Draw")){result=status;finished=true;}
    label=(state.turn==="w"?"White":"Black")+" to move"+(status==="Check"?" · Check":"");
  } else if(game==="checkers"){
    if(!legal.length){result=(state.turn==="w"?"Black":"White")+" wins";finished=true;}
    label=(state.turn==="w"?"White":"Black")+" to move"+(state.forced!==null?" · Continue jumping":"");
  } else {
    result=game==="tic"?lineWinner(state.board,3,3,3):lineWinner(state.board,6,7,4);
    if(result){finished=true;result=result==="Draw"?"Draw":result+" wins";}
    label=state.turn+" to move";
  }
  $("status").textContent=result||label;
  state.board.forEach((p,i)=>{
    const b=document.createElement("button");b.type="button";
    if(game==="chess"||game==="checkers"){
      const dark=((i>>3)+(i&7))%2===1;b.className=dark?"dark":"light";
      if(i===selected)b.classList.add("selected");
      if(legal.some(m=>m.from===selected&&m.to===i))b.classList.add("legal");
      if(game==="chess"&&p){b.textContent=glyph[p];b.classList.add(p===p.toUpperCase()?"piece-w":"piece-b");}
      if(game==="checkers"&&p){b.textContent=p===p.toUpperCase()?"♛":"●";b.classList.add(p.toLowerCase()==="w"?"piece-w":"piece-b");}
      b.setAttribute("aria-label",nameSquare(i)+(p?" "+p:" empty"));
    } else if(game==="connect"){
      const disc=document.createElement("span");disc.className="disc"+(p==="X"?" red":p==="O"?" yellow":"");b.append(disc);
      b.setAttribute("aria-label","Column "+(i%7+1)+(p?", "+p:""));
    } else {b.textContent=p||"";b.setAttribute("aria-label","Square "+(i+1)+(p?", "+p:" empty"));}
    b.disabled=finished || (game==="tic"&&!!p);
    b.addEventListener("click",()=>choose(i));board.append(b);
  });
}
function choose(i){
  if(finished)return;
  if(game==="tic"){if(!state.board[i])state=ticPlay(state,i);}
  else if(game==="connect"){try{state=connectPlay(state,i%7);}catch{$("status").textContent="Column is full.";return;}}
  else {
    const legal=moves(), candidates=legal.filter(m=>m.from===selected&&m.to===i);
    if(candidates.length){
      const m=candidates.find(x=>!x.promotion||x.promotion===$("promotion").value)||candidates[0];
      state=game==="chess"?chessPlay(state,m):checkersPlay(state,m);
      selected=game==="checkers"?state.forced:null;
    } else if(legal.some(m=>m.from===i))selected=i;
    else if(state.forced===null||state.forced===undefined)selected=null;
  }
  render();
}
$("reset").addEventListener("click",()=>begin(game));begin(game);
