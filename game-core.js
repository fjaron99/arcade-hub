const inside = (r,c) => r>=0 && r<8 && c>=0 && c<8;
const side = p => !p ? null : p===p.toUpperCase() ? "w" : "b";
const other = s => s==="w"?"b":"w";
const ORTH=[[1,0],[-1,0],[0,1],[0,-1]], DIAG=[[1,1],[1,-1],[-1,1],[-1,-1]];
const KNIGHT=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
export function chessStart() {
  return {board:[..."rnbqkbnr",..."pppppppp",...Array(32).fill(""),..."PPPPPPPP",..."RNBQKBNR"],
    turn:"w", rights:"KQkq", ep:null, half:0};
}
function attacked(board, target, by) {
  const r=target>>3,c=target&7;
  for(const [dr,dc] of [[by==="w"?1:-1,-1],[by==="w"?1:-1,1]]) {
    const y=r+dr,x=c+dc;if(inside(y,x)&&board[y*8+x]===(by==="w"?"P":"p"))return true;
  }
  for(const [dr,dc] of KNIGHT){const y=r+dr,x=c+dc;if(inside(y,x)&&board[y*8+x]===(by==="w"?"N":"n"))return true;}
  for(const [dr,dc] of [...ORTH,...DIAG]){
    for(let d=1;d<8;d++){const y=r+dr*d,x=c+dc*d;if(!inside(y,x))break;
      const p=board[y*8+x];if(!p)continue;
      if(side(p)===by){const t=p.toLowerCase(),diag=dr!==0&&dc!==0;
        if(t==="q"||(diag&&t==="b")||(!diag&&t==="r")||(d===1&&t==="k"))return true;}
      break;
    }
  }
  return false;
}
export function inCheck(state, who=state.turn) {
  const king=state.board.indexOf(who==="w"?"K":"k");
  return king<0 || attacked(state.board,king,other(who));
}
function pseudo(s) {
  const out=[], b=s.board, who=s.turn;
  function add(from,to,extra={}) {
    if(side(b[to])===who || b[to]?.toLowerCase()==="k")return;
    if(b[from].toLowerCase()==="p" && ((to>>3)===0||(to>>3)===7)) {
      for(const p of ["q","r","b","n"])out.push({from,to,promotion:p,...extra});
    } else out.push({from,to,...extra});
  }
  for(let i=0;i<64;i++){
    const p=b[i];if(side(p)!==who)continue;
    const r=i>>3,c=i&7,t=p.toLowerCase();
    if(t==="p"){
      const dr=who==="w"?-1:1, nr=r+dr;
      if(inside(nr,c)&&!b[nr*8+c]){add(i,nr*8+c);
        if(r===(who==="w"?6:1)&&!b[(r+2*dr)*8+c])add(i,(r+2*dr)*8+c);}
      for(const dc of [-1,1])if(inside(nr,c+dc)){const to=nr*8+c+dc;
        if(b[to]&&side(b[to])!==who)add(i,to);
        else if(to===s.ep && b[r*8+c+dc]===(who==="w"?"p":"P"))add(i,to,{epCapture:r*8+c+dc});}
    } else if(t==="n"||t==="k"){
      for(const [dr,dc] of t==="n"?KNIGHT:[...ORTH,...DIAG]){
        const y=r+dr,x=c+dc;if(inside(y,x))add(i,y*8+x);
      }
      if(t==="k" && i===(who==="w"?60:4) && !inCheck(s,who)){
        const base=who==="w"?56:0, rook=who==="w"?"R":"r";
        for(const [right,rf,empty,pass,to] of who==="w"?
          [["K",7,[5,6],5,6],["Q",0,[1,2,3],3,2]]:
          [["k",7,[5,6],5,6],["q",0,[1,2,3],3,2]]){
          if(s.rights.includes(right)&&b[base+rf]===rook&&empty.every(x=>!b[base+x])&&
            !attacked(b,base+pass,other(who))&&!attacked(b,base+to,other(who)))
            add(i,base+to,{castle:[base+rf,base+pass]});
        }
      }
    } else {
      const dirs=t==="b"?DIAG:t==="r"?ORTH:[...ORTH,...DIAG];
      for(const [dr,dc] of dirs)for(let d=1;d<8;d++){
        const y=r+dr*d,x=c+dc*d;if(!inside(y,x))break;const to=y*8+x;
        add(i,to);if(b[to])break;
      }
    }
  }
  return out;
}
function applyChess(s,m) {
  const b=s.board.slice(), p=b[m.from], capture=!!b[m.to]||m.epCapture!==undefined;
  b[m.from]="";b[m.to]=m.promotion?(s.turn==="w"?m.promotion.toUpperCase():m.promotion):p;
  if(m.epCapture!==undefined)b[m.epCapture]="";
  if(m.castle){b[m.castle[1]]=b[m.castle[0]];b[m.castle[0]]="";}
  let rights=s.rights;
  if(p==="K")rights=rights.replace(/[KQ]/g,"");
  if(p==="k")rights=rights.replace(/[kq]/g,"");
  for(const [square,flag] of [[0,"q"],[7,"k"],[56,"Q"],[63,"K"]])
    if(m.from===square||m.to===square)rights=rights.replace(flag,"");
  return {board:b,turn:other(s.turn),rights,ep:p.toLowerCase()==="p"&&Math.abs(m.to-m.from)===16?(m.to+m.from)/2:null,
    half:p.toLowerCase()==="p"||capture?0:s.half+1};
}
export function chessMoves(s) { return pseudo(s).filter(m=>!inCheck(applyChess(s,m),s.turn)); }
export function chessPlay(s,m) {
  const legal=chessMoves(s).find(x=>x.from===m.from&&x.to===m.to&&x.promotion===m.promotion);
  if(!legal)throw Error("Illegal chess move");return applyChess(s,legal);
}
export function chessStatus(s) {
  if(!chessMoves(s).length)return inCheck(s)?"Checkmate":"Stalemate";
  if(s.half>=100)return "Draw by fifty-move rule";
  return inCheck(s)?"Check":"Playing";
}
export function connectStart() {return {board:Array(42).fill(""),turn:"X"};}
export function connectPlay(s,col) {
  if(!Number.isInteger(col)||col<0||col>6)throw Error("Invalid column");
  const b=s.board.slice();let i=35+col;while(i>=0&&b[i])i-=7;
  if(i<0)throw Error("Column full");b[i]=s.turn;
  return {board:b,turn:s.turn==="X"?"O":"X"};
}
export function lineWinner(b,rows,cols,n) {
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(b[r*cols+c])
    for(const [dr,dc] of [[1,0],[0,1],[1,1],[1,-1]]){
      const y=r+(n-1)*dr,x=c+(n-1)*dc;
      if(y<0||y>=rows||x<0||x>=cols)continue;
      if(Array.from({length:n},(_,i)=>b[(r+i*dr)*cols+c+i*dc]).every(v=>v===b[r*cols+c]))return b[r*cols+c];
    }
  return b.every(Boolean)?"Draw":null;
}
export function ticStart(){return {board:Array(9).fill(""),turn:"X"};}
export function ticPlay(s,i){if(!Number.isInteger(i)||i<0||i>8||s.board[i])throw Error("Invalid square");
  const b=s.board.slice();b[i]=s.turn;return {board:b,turn:s.turn==="X"?"O":"X"};}
export function checkersStart(){
  const board=Array.from({length:64},(_,i)=>{const r=i>>3,c=i&7;return (r+c)%2?(r<3?"b":r>4?"w":""):"";});
  return {board,turn:"w",forced:null};
}
function checkerJumps(s,from,onlyCapture=false){
  const b=s.board,p=b[from];if(!p||p[0].toLowerCase()!==s.turn)return [];
  const king=p!==p.toLowerCase(),r=from>>3,c=from&7;
  const dirs=king?DIAG:DIAG.filter(([dr])=>dr===(s.turn==="w"?-1:1)),out=[];
  for(const [dr,dc] of dirs){
    const y=r+dr,x=c+dc;if(!inside(y,x))continue;const mid=y*8+x;
    if(!b[mid]&&!onlyCapture)out.push({from,to:mid});
    const yy=y+dr,xx=x+dc;
    if(b[mid]&&b[mid].toLowerCase()!==s.turn&&inside(yy,xx)&&!b[yy*8+xx])
      out.push({from,to:yy*8+xx,capture:mid});
  }
  return out;
}
export function checkersMoves(s){
  if(s.forced!==null)return checkerJumps(s,s.forced,true);
  const all=s.board.flatMap((p,i)=>p&&p.toLowerCase()===s.turn?checkerJumps(s,i):[]);
  const captures=all.filter(m=>m.capture!==undefined);return captures.length?captures:all;
}
export function checkersPlay(s,m){
  const legal=checkersMoves(s).find(x=>x.from===m.from&&x.to===m.to);
  if(!legal)throw Error("Illegal checkers move");
  const b=s.board.slice(),p=b[legal.from];b[legal.from]="";b[legal.to]=p;
  if(legal.capture!==undefined)b[legal.capture]="";
  const row=legal.to>>3, crown=p===p.toLowerCase()&&((s.turn==="w"&&row===0)||(s.turn==="b"&&row===7));
  if(crown)b[legal.to]=p.toUpperCase();
  const next={board:b,turn:s.turn,forced:legal.to};
  if(!crown&&legal.capture!==undefined&&checkerJumps(next,legal.to,true).length)return next;
  return {board:b,turn:other(s.turn),forced:null};
}
