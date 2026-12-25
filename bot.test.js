import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseBotMove,playBotMove} from './bot.js';
import {chessStart,chessMoves,checkersStart,checkersMoves,ticStart,ticPlay,connectStart,connectPlay,lineWinner} from './game-core.js';

test('tic bot takes a win and blocks a loss',()=>{
  let s=ticStart();for(const i of [0,3,1,4,8])s=ticPlay(s,i);
  assert.equal(chooseBotMove('tic',s),5);
  s=ticStart();for(const i of [0,4,1])s=ticPlay(s,i);
  assert.equal(chooseBotMove('tic',s),2);
});
test('connect bot wins and blocks immediate threats',()=>{
  let s=connectStart();for(const c of [1,0,1,0,2,0,2])s=connectPlay(s,c);
  assert.equal(chooseBotMove('connect',s),0);
  assert.equal(lineWinner(playBotMove('connect',s,0).board,6,7,4),'O');
  s=connectStart();for(const c of [0,1,0,2,0])s=connectPlay(s,c);
  assert.equal(chooseBotMove('connect',s),0);
});
test('board bots return legal moves',()=>{
  const chess={...chessStart(),turn:'b'};
  const cm=chooseBotMove('chess',chess);
  assert.ok(chessMoves(chess).some(m=>m.from===cm.from&&m.to===cm.to&&m.promotion===cm.promotion));
  assert.equal(playBotMove('chess',chess,cm).turn,'w');
  const checkers={...checkersStart(),turn:'b'};
  const jm=chooseBotMove('checkers',checkers);
  assert.ok(checkersMoves(checkers).some(m=>m.from===jm.from&&m.to===jm.to));
  assert.equal(playBotMove('checkers',checkers,jm).turn,'w');
});
