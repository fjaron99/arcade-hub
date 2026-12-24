import test from "node:test";
import assert from "node:assert/strict";
import {chessStart,chessMoves,chessPlay,chessStatus,checkersStart,checkersMoves,checkersPlay,connectStart,connectPlay,ticStart,ticPlay,lineWinner} from "./game-core.js";
const sq=name=>(8-Number(name[1]))*8+"abcdefgh".indexOf(name[0]);
function play(s,a,b,promotion){return chessPlay(s,{from:sq(a),to:sq(b),...(promotion?{promotion}:{})});}
test("chess legal opening moves and two-ply tree",()=>{
  const s=chessStart(), moves=chessMoves(s);assert.equal(moves.length,20);
  assert.equal(moves.reduce((n,m)=>n+chessMoves(chessPlay(s,m)).length,0),400);
});
test("checkmate and illegal moves",()=>{
  let s=chessStart();s=play(s,"f2","f3");s=play(s,"e7","e5");s=play(s,"g2","g4");s=play(s,"d8","h4");
  assert.equal(chessStatus(s),"Checkmate");assert.throws(()=>play(chessStart(),"e2","e5"));
});
test("castling, en passant and promotion",()=>{
  let s=chessStart();s=play(s,"e2","e4");s=play(s,"a7","a6");s=play(s,"e4","e5");s=play(s,"d7","d5");
  s=play(s,"e5","d6");assert.equal(s.board[sq("d5")],"");assert.equal(s.board[sq("d6")],"P");
  const castle={board:Array(64).fill(""),turn:"w",rights:"K",ep:null,half:0};
  castle.board[sq("e1")]="K";castle.board[sq("h1")]="R";castle.board[sq("e8")]="k";
  const castled=play(castle,"e1","g1");assert.equal(castled.board[sq("f1")],"R");assert.equal(castled.rights,"");
  const p={board:Array(64).fill(""),turn:"w",rights:"",ep:null,half:0};
  p.board[sq("e1")]="K";p.board[sq("e8")]="k";p.board[sq("a7")]="P";
  assert.equal(play(p,"a7","a8","n").board[sq("a8")],"N");
});
test("checkers enforces captures and chained jumps",()=>{
  assert.equal(checkersMoves(checkersStart()).length,7);
  const s={board:Array(64).fill(""),turn:"w",forced:null};
  s.board[42]="w";s.board[35]="b";s.board[19]="b";s.board[46]="w";
  const moves=checkersMoves(s);assert.deepEqual(moves,[{from:42,to:28,capture:35}]);
  const next=checkersPlay(s,moves[0]);assert.equal(next.turn,"w");assert.equal(next.forced,28);
  assert.deepEqual(checkersMoves(next),[{from:28,to:10,capture:19}]);
  assert.equal(checkersPlay(next,checkersMoves(next)[0]).turn,"b");
});
test("connect four and tic tac toe detect wins and reject invalid moves",()=>{
  let s=connectStart();for(const c of [0,1,0,1,0,1,0])s=connectPlay(s,c);
  assert.equal(lineWinner(s.board,6,7,4),"X");assert.throws(()=>connectPlay(s,7));
  let t=ticStart();for(const i of [0,3,1,4,2])t=ticPlay(t,i);
  assert.equal(lineWinner(t.board,3,3,3),"X");assert.throws(()=>ticPlay(t,0));
});
