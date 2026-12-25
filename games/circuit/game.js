import {levels, createLevel, rotateTile, power, N, E, S, W} from "./core.js";
const byId = id => document.getElementById(id);
const boardElement=byId("board"), levelSelect=byId("level");
let levelIndex=0, board=[], moves=0, finished=false;
const paths = [[N,"M50 50 V0"],[E,"M50 50 H100"],[S,"M50 50 V100"],[W,"M50 50 H0"]];
function best() {
  try { return JSON.parse(localStorage.getItem("circuit-garden-best") || "{}") || {}; }
  catch { return {}; }
}
function saveBest() {
  try {
    const scores=best();
    if (!scores[levelIndex] || moves < scores[levelIndex]) {
      scores[levelIndex]=moves;
      localStorage.setItem("circuit-garden-best",JSON.stringify(scores));
    }
  } catch { /* Storage may be disabled. */ }
}
function render() {
  const level=levels[levelIndex], n=level.size;
  const sourceRow=level.path[0][0], exitRow=level.path[level.path.length-1][0];
  const result=power(board,n,sourceRow,exitRow);
  boardElement.style.setProperty("--size",n);
  byId("source").style.setProperty("--position", ((sourceRow+.5)/n*100)+"%");
  byId("exit").style.setProperty("--position", ((exitRow+.5)/n*100)+"%");
  byId("exit").classList.toggle("connected",result.won);
  boardElement.querySelectorAll("button").forEach((tile,i) => {
    const mask=board[i];
    tile.classList.toggle("lit",result.tiles.has(i));
    tile.setAttribute("aria-label","Row "+(Math.floor(i/n)+1)+", column "+(i%n+1)+", "+paths.filter(([bit])=>mask&bit).map(([bit])=>({1:"north",2:"east",4:"south",8:"west"})[bit]).join(" and "));
    tile.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true">'+
      paths.filter(([bit])=>mask&bit).map(([,d])=>'<path d="'+d+'"/>').join("")+
      '<circle cx="50" cy="50" r="7"/></svg>';
  });
  if (result.won && !finished) { finished=true; saveBest(); }
  const record=best()[levelIndex];
  byId("moves").textContent="Moves "+moves+(Number.isFinite(record) ? " · Best "+record : "");
  byId("status").textContent=result.won ? "Connected! Level complete." : "Connect the source to the exit.";
  byId("next").hidden=!result.won || levelIndex===levels.length-1;
}
function restart() {
  const level=levels[levelIndex], n=level.size;
  board=createLevel(level); moves=0; finished=false;
  boardElement.replaceChildren();
  board.forEach((_,i) => {
    const tile=document.createElement("button");
    tile.type="button"; tile.className="tile";
    tile.addEventListener("click", () => {
      if (finished) return;
      board=rotateTile(board,i); moves++; render();
    });
    tile.addEventListener("keydown", e => {
      const offsets={ArrowUp:-n,ArrowDown:n,ArrowLeft:-1,ArrowRight:1};
      if (!(e.key in offsets)) return;
      const j=i+offsets[e.key];
      if (j<0 || j>=n*n || (e.key==="ArrowLeft" && i%n===0) || (e.key==="ArrowRight" && i%n===n-1)) return;
      e.preventDefault(); boardElement.children[j].focus();
    });
    boardElement.append(tile);
  });
  render();
}
levels.forEach((level,i) => {
  const option=document.createElement("option");
  option.value=i; option.textContent=(i+1)+". "+level.name; levelSelect.append(option);
});
levelSelect.addEventListener("change", () => { levelIndex=Number(levelSelect.value); restart(); });
byId("restart").addEventListener("click",restart);
byId("next").addEventListener("click", () => {
  if (levelIndex<levels.length-1) { levelIndex++; levelSelect.value=String(levelIndex); restart(); levelSelect.focus(); }
});
restart();
