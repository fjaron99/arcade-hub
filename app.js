let activeGame = null;
let gameMode = null;
let myPlayerNum = 1;
let gameOver = false;

let peer = null;
let conn = null;
let opponentName = "Opponent";

const nameInput = document.getElementById("username-input");
nameInput.value = localStorage.getItem("hub_username") || `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
nameInput.addEventListener("change", () => localStorage.setItem("hub_username", nameInput.value));

window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const game = params.get("game");
  const roomId = params.get("room");
  if (game && roomId) {
    openGame(game);
    joinMultiplayerRoom(roomId);
  }
});

function showHub() {
  document.getElementById("hub-view").classList.remove("hidden");
  document.getElementById("game-view").classList.add("hidden");
  window.history.replaceState({}, "", window.location.pathname);
  if (peer) { peer.destroy(); peer = null; }
}

function openGame(gameName) {
  activeGame = gameName;
  gameMode = null;
  gameOver = false;
  if (peer) { peer.destroy(); peer = null; }

  document.getElementById("hub-view").classList.add("hidden");
  document.getElementById("game-view").classList.remove("hidden");
  document.getElementById("invite-box").classList.add("hidden");
  document.getElementById("rematch-btn").classList.add("hidden");

  const titles = { chess: "Chess Online", checkers: "Checkers Online", connect4: "4 in a Row" };
  document.getElementById("active-game-title").textContent = titles[gameName] || "Game";

  document.getElementById("chess-board").classList.add("hidden");
  document.getElementById("checkers-board").classList.add("hidden");
  document.getElementById("c4-board").classList.add("hidden");

  if (gameName === "chess") {
    document.getElementById("chess-board").classList.remove("hidden");
    initChess();
  } else if (gameName === "checkers") {
    document.getElementById("checkers-board").classList.remove("hidden");
    initCheckers();
  } else if (gameName === "connect4") {
    document.getElementById("c4-board").classList.remove("hidden");
    initC4();
  }
  setStatus('Choose "Create Friend Link" or "Play vs Bot" to begin!');
}

function setStatus(msg) {
  document.getElementById("status-banner").textContent = msg;
}

// ================= MULTIPLAYER (PEERJS) =================
function createMultiplayerRoom() {
  if (peer) peer.destroy();
  gameMode = "p2p";
  myPlayerNum = 1;
  resetActiveGame();
  setStatus("Creating room...");

  const shortId = "hub-" + Math.random().toString(36).substring(2, 7);
  peer = new Peer(shortId);

  peer.on("open", (id) => {
    const link = `${window.location.origin}${window.location.pathname}?game=${activeGame}&room=${id}`;
    document.getElementById("share-url").value = link;
    document.getElementById("invite-box").classList.remove("hidden");
    setStatus("Waiting for your friend to open the link...");
  });

  peer.on("connection", (connection) => {
    conn = connection;
    setupConnectionHandlers();
  });
}

function joinMultiplayerRoom(roomId) {
  gameMode = "p2p";
  myPlayerNum = 2;
  setStatus("Connecting to friend's room...");
  peer = new Peer();

  peer.on("open", () => {
    conn = peer.connect(roomId);
    setupConnectionHandlers();
  });
}

function setupConnectionHandlers() {
  conn.on("open", () => {
    conn.send({ type: "hello", name: nameInput.value });
    resetActiveGame();
    updateTurnBanner();
  });

  conn.on("data", (data) => {
    if (data.type === "hello") {
      opponentName = data.name;
      updateTurnBanner();
    } else if (data.type === "move") {
      applyRemoteMove(data.payload);
    } else if (data.type === "rematch") {
      resetActiveGame();
      updateTurnBanner();
    }
  });

  conn.on("close", () => setStatus(`${opponentName} disconnected.`));
}

function copyInviteLink() {
  const input = document.getElementById("share-url");
  input.select();
  navigator.clipboard.writeText(input.value);
  setStatus("Link copied! Send it to your friend.");
}

function startBotGame() {
  if (peer) { peer.destroy(); peer = null; }
  document.getElementById("invite-box").classList.add("hidden");
  gameMode = "bot";
  myPlayerNum = 1;
  opponentName = "PlayGrid Bot";
  resetActiveGame();
  updateTurnBanner();
}

function requestRematch() {
  resetActiveGame();
  updateTurnBanner();
  if (gameMode === "p2p" && conn?.open) conn.send({ type: "rematch" });
}

function resetActiveGame() {
  gameOver = false;
  document.getElementById("rematch-btn").classList.add("hidden");
  if (activeGame === "chess") initChess();
  if (activeGame === "checkers") initCheckers();
  if (activeGame === "connect4") initC4();
}

function applyRemoteMove(payload) {
  if (activeGame === "chess") {
    chessGame.move(payload);
    renderChess();
    checkChessEnd();
  } else if (activeGame === "checkers") {
    executeCheckerMove(payload.fromR, payload.fromC, payload.toR, payload.toC, false);
  } else if (activeGame === "connect4") {
    dropC4Disc(payload.col, c4Turn, false);
  }
}

function updateTurnBanner() {
  if (gameOver) return;
  if (activeGame === "chess") {
    const myColor = myPlayerNum === 1 ? "w" : "b";
    setStatus(chessGame.turn() === myColor
      ? `Your turn! (${myPlayerNum === 1 ? "White" : "Black"})`
      : `Waiting for ${opponentName}...`);
  } else if (activeGame === "checkers") {
    setStatus(ckTurn === myPlayerNum
      ? `Your turn! (${myPlayerNum === 1 ? "Red" : "Black"})`
      : `Waiting for ${opponentName}...`);
  } else if (activeGame === "connect4") {
    setStatus(c4Turn === myPlayerNum
      ? `Your turn! (${myPlayerNum === 1 ? "Red" : "Yellow"})`
      : `Waiting for ${opponentName}...`);
  }
}

// ================= 1. CHESS =================
let chessGame = null;
let selectedSq = null;
const CHESS_ICONS = {
  p: "♟", r: "♜", n: "♞", b: "♝", q: "♛", k: "♚",
  P: "♙", R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔"
};

function initChess() {
  chessGame = new Chess();
  selectedSq = null;
  renderChess();
}

function renderChess() {
  const boardEl = document.getElementById("chess-board");
  boardEl.innerHTML = "";
  const state = chessGame.board();
  const validTargets = selectedSq
    ? chessGame.moves({ square: selectedSq, verbose: true }).map(m => m.to)
    : new Array();

  const rows = myPlayerNum === 1 ? new Array(0,1,2,3,4,5,6,7) : new Array(7,6,5,4,3,2,1,0);
  const cols = myPlayerNum === 1 ? new Array(0,1,2,3,4,5,6,7) : new Array(7,6,5,4,3,2,1,0);

  for (const r of rows) {
    for (const c of cols) {
      const sqName = String.fromCharCode(97 + c) + (8 - r);
      const sq = document.createElement("div");
      sq.className = "sq " + ((r + c) % 2 === 0 ? "light" : "dark");
      if (selectedSq === sqName) sq.classList.add("selected");
      if (validTargets.includes(sqName)) sq.classList.add("valid-target");

      const piece = state.at(r).at(c);
      if (piece) {
        const span = document.createElement("span");
        span.className = "chess-piece " + (piece.color === "w" ? "white" : "black");
        const key = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
        span.textContent = CHESS_ICONS[key];
        sq.appendChild(span);
      }

      sq.onclick = () => handleChessClick(sqName);
      boardEl.appendChild(sq);
    }
  }
}

function handleChessClick(sqName) {
  if (gameOver || !gameMode) return;
  if (gameMode === "p2p" && (!conn || !conn.open)) return;

  const myColor = myPlayerNum === 1 ? "w" : "b";
  if (chessGame.turn() !== myColor) return;

  if (selectedSq) {
    const moveObj = { from: selectedSq, to: sqName, promotion: "q" };
    const result = chessGame.move(moveObj);
    selectedSq = null;
    if (result) {
      renderChess();
      if (gameMode === "p2p" && conn?.open) conn.send({ type: "move", payload: moveObj });
      if (!checkChessEnd() && gameMode === "bot") {
        setTimeout(makeChessBotMove, 400);
      }
      return;
    }
  }

  const piece = chessGame.get(sqName);
  if (piece && piece.color === myColor) {
    selectedSq = sqName;
  } else {
    selectedSq = null;
  }
  renderChess();
}

function makeChessBotMove() {
  if (gameOver) return;
  const moves = chessGame.moves({ verbose: true });
  if (moves.length === 0) return;
  const captures = moves.filter(m => m.captured);
  const pick = captures.length > 0
    ? captures.at(Math.floor(Math.random() * captures.length))
    : moves.at(Math.floor(Math.random() * moves.length));
  chessGame.move(pick);
  renderChess();
  checkChessEnd();
}

function checkChessEnd() {
  if (chessGame.in_checkmate()) {
    gameOver = true;
    const myColor = myPlayerNum === 1 ? "w" : "b";
    setStatus(chessGame.turn() !== myColor ? "Checkmate! You win! 🎉" : `Checkmate! ${opponentName} wins!`);
    document.getElementById("rematch-btn").classList.remove("hidden");
    return true;
  }
  if (chessGame.in_draw()) {
    gameOver = true;
    setStatus("Game ended in a draw!");
    document.getElementById("rematch-btn").classList.remove("hidden");
    return true;
  }
  updateTurnBanner();
  return false;
}

// ================= 2. CHECKERS =================
let ckBoard = new Array();
let ckTurn = 1;
let ckSelected = null;

function initCheckers() {
  ckTurn = 1;
  ckSelected = null;
  ckBoard = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) ckBoard.at(r)[c] = 2;
        if (r > 4) ckBoard.at(r)[c] = 1;
      }
    }
  }
  renderCheckers();
}

function renderCheckers() {
  const boardEl = document.getElementById("checkers-board");
  boardEl.innerHTML = "";
  const validMoves = ckSelected ? getCheckerMoves(ckSelected.r, ckSelected.c) : new Array();

  const rows = myPlayerNum === 1 ? new Array(0,1,2,3,4,5,6,7) : new Array(7,6,5,4,3,2,1,0);
  const cols = myPlayerNum === 1 ? new Array(0,1,2,3,4,5,6,7) : new Array(7,6,5,4,3,2,1,0);

  for (const r of rows) {
