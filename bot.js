import {chessMoves,chessPlay,chessStatus,checkersMoves,checkersPlay,connectPlay,ticPlay,lineWinner} from './game-core.js';

const value={p:1,n:3,b:3,r:5,q:9,k:0};
function ticScore(state, depth=0) {
  const result=lineWinner(state.board,3,3,3);
  if(result) return result==='Draw'?0:result==='O'?10-depth:depth-10;
  const scores=state.board.flatMap((p,i)=>p?[]:[ticScore(ticPlay(state,i),depth+1)]);
  return state.turn==='O'?Math.max(...scores):Math.min(...scores);
}
export function chooseBotMove(game,state) {
  if(game==='tic') {
    const choices=state.board.flatMap((p,i)=>p?[]:[i]);
    return choices.sort((a,b)=>ticScore(ticPlay(state,b))-ticScore(ticPlay(state,a)))[0]??null;
  }
  if(game==='connect') {
    const choices=[3,2,4,1,5,0,6].filter(c=>!state.board[c]);
    for(const c of choices) if(lineWinner(connectPlay(state,c).board,6,7,4)===state.turn)return c;
    const opponent={...state,turn:state.turn==='X'?'O':'X'};
    for(const c of choices) if(lineWinner(connectPlay(opponent,c).board,6,7,4)===opponent.turn)return c;
    const safe=choices.filter(c=>{
      const next=connectPlay(state,c);
      return ![0,1,2,3,4,5,6].some(k=>!next.board[k]&&lineWinner(connectPlay(next,k).board,6,7,4)===next.turn);
    });
    return safe[0]??choices[0]??null;
  }
  if(game==='checkers') {
    const moves=checkersMoves(state);
    const score=m=>(m.capture!==undefined?10:0)+((m.to>>3)===7?4:0)-Math.abs((m.to&7)-3.5);
    return moves.sort((a,b)=>score(b)-score(a))[0]??null;
  }
  if(game==='chess') {
    const moves=chessMoves(state);
    const score=m=>{
      const captured=state.board[m.to]|| (m.epCapture!==undefined?'p':'');
      const next=chessPlay(state,m);
      const status=chessStatus(next);
      return (status==='Checkmate'?1000:0)+(value[captured.toLowerCase()]??0)*10+
        (m.promotion?value[m.promotion]:0)+(m.castle?3:0)+(status==='Check'?2:0)-Math.abs((m.to&7)-3.5)*.1;
    };
    return moves.map(m=>({m,score:score(m)})).sort((a,b)=>b.score-a.score)[0]?.m??null;
  }
  return null;
}
export function playBotMove(game,state,move) {
  if(game==='tic')return ticPlay(state,move);
  if(game==='connect')return connectPlay(state,move);
  if(game==='checkers')return checkersPlay(state,move);
  if(game==='chess')return chessPlay(state,move);
  throw Error('Unknown game');
}
