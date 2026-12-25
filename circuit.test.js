import test from "node:test";
import assert from "node:assert/strict";
import {levels,solution,createLevel,rotateTile,turn,power,W,E} from "./games/circuit/core.js";
for (const level of levels) {
  test(level.name+" has a reachable solution and a scrambled start",()=>{
    const n=level.size, start=level.path[0][0], end=level.path.at(-1)[0];
    assert.equal(power(solution(level),n,start,end).won,true);
    assert.equal(power(createLevel(level),n,start,end).won,false);
    assert.deepEqual(createLevel(level),createLevel(level));
    let board=createLevel(level);
    for (let i=0;i<board.length;i++) {
      let rotations=0;
      while (board[i]!==solution(level)[i] && rotations<4) { board=rotateTile(board,i); rotations++; }
      assert.ok(rotations<4);
    }
    assert.equal(power(board,n,start,end).won,true);
  });
}
test("rotation is immutable and cycles after four turns",()=>{
  const board=[1,3,5,15], next=rotateTile(board,0);
  assert.deepEqual(board,[1,3,5,15]);
  assert.equal(next[0],2);
  for (const mask of board) assert.equal(turn(turn(turn(turn(mask)))),mask);
  assert.throws(()=>rotateTile(board,-1),RangeError);
});
test("unmatched edges do not carry power",()=>{
  assert.equal(power([W|E, E, 0, 0],2,0,0).won,false);
  assert.equal(power([W|E, W|E, 0, 0],2,0,0).won,true);
});
