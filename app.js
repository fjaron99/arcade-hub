const ROWS = 6, COLS = 7;
let board = [];
let currentTurn = 1;
let myPlayerNum = 1;
let gameMode = null;
let gameOver = false;

let peer = null;
let conn = null;
let opponentName = "Opponent";

const nameInput = document.getElementById("username-input");
nameInput.value = localStorage.getItem("hub_username") || `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
nameInput.addEventListener("change", () => localStorage.setItem("hub_username", nameInput.value));

window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const roomId = params.get("room");
  if (roomId) {
    openGame("connect4");
    joinMultiplayerRoom(roomId);
  }
});

function showHub() {
  document.getElementById("hub-view").classList.remove("hidden");
  document.getElementById("game-view").classList.add("hidden");
  window.history.replaceState({}, "", window.location.pathname);
  if (peer) { peer.destroy(); peer = null; }
}

function openGame() {
  document.getElementById("hub-view").classList.add("hidden");
  document.getElementById("game-view").classList.remove("hidden");
  resetBoardState();
  renderBoard();
}

function resetBoardState() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  currentTurn = 1;
  gameOver = false;
  document.getElementById("rematch-btn").classList.add("hidden");
}

function renderBoard() {
  const boardEl = document.getElementById("c4-board");
  boardEl.innerHTML = "";
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.className = "c4-cell";
      if (board[r][c] === 1) cell.classList.add("p1");
      if (board[r][c] === 2) cell.classList.add("p2");
      cell.onclick = () => handleColumnClick(c);
      boardEl.appendChild(cell);
    }
  }
}

function setStatus(msg) {
  document.getElementById("status-banner").textContent = msg;
}

function startBotGame() {
  if (peer) { peer.destroy(); peer = null; }
  document.getElementById("invite-box").classList.add("hidden");
  gameMode = "bot";
  myPlayerNum = 1;
  opponentName = "ArcadeBot";
  resetBoardState();
  renderBoard();
  setStatus("Your turn! (Red 🔴)");
}

function makeBotMove() {
  if (gameOver) return;
  const validCols = [];
  for (let c = 0; c < COLS; c++) if (board[0][c] === 0) validCols.push(c);
  if (validCols.length === 0) return;

  let chosenCol = validCols[Math.floor(Math.random() * validCols.length)];
  const checkOrder = new Array(2, 1);
  for (const player of checkOrder) {
    for (const c of validCols) {
      const r = getAvailableRow(c);
      board[r][c] = player;
      if (checkWin(r, c, player)) chosenCol = c;
      board[r][c] = 0;
    }
  }
  dropDisc(chosenCol, 2);
}

function createMultiplayerRoom() {
  if (peer) peer.destroy();
  gameMode = "p2p";
  myPlayerNum = 1;
  resetBoardState();
  renderBoard();
  setStatus("Creating room...");

  const shortId = "hub-" + Math.random().toString(36).substring(2, 7);
  peer = new Peer(shortId);

  peer.on("open", (id) => {
    const link = `${window.location.origin}${window.location.pathname}?room=${id}`;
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
    resetBoardState();
    renderBoard();
    updateTurnStatus();
  });

  conn.on("data", (data) => {
    if (data.type === "hello") {
      opponentName = data.name;
      updateTurnStatus();
    } else if (data.type === "move") {
      dropDisc(data.col, currentTurn, false);
    } else if (data.type === "rematch") {
      resetBoardState();
      renderBoard();
      updateTurnStatus();
    }
  });

  conn.on("close", () => setStatus(`${opponentName} disconnected.`));
}

function copyInviteLink() {
  const input = document.getElementById("share-url");
  input.select();
  navigator.clipboard.writeText(input.value);
  setStatus("Link copied! Paste it to a friend.");
}

function handleColumnClick(col) {
  if (gameOver || !gameMode) return;
  if (gameMode === "p2p" && (!conn || !conn.open)) return;
  if (currentTurn !== myPlayerNum) return;

  if (dropDisc(col, myPlayerNum, true)) {
    if (gameMode === "bot" && !gameOver) {
      setTimeout(makeBotMove, 400);
    }
  }
}

function getAvailableRow(col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

function dropDisc(col, player, sendToPeer = false) {
  const row = getAvailableRow(col);
  if (row === -1) return false;

  board[row][col] = player;
  renderBoard();

  if (sendToPeer && gameMode === "p2p" && conn?.open) {
    conn.send({ type: "move", col });
  }

  if (checkWin(row, col, player)) {
    gameOver = true;
    const winnerText = player === myPlayerNum ? "You win! 🎉" : `${opponentName} wins!`;
    setStatus(winnerText);
    document.getElementById("rematch-btn").classList.remove("hidden");
    return true;
  }

  if (board[0].every((cell) => cell !== 0)) {
    gameOver = true;
    setStatus("It's a draw!");
    document.getElementById("rematch-btn").classList.remove("hidden");
    return true;
  }

  currentTurn = currentTurn === 1 ? 2 : 1;
  updateTurnStatus();
  return true;
}

function updateTurnStatus() {
  if (gameOver) return;
  if (currentTurn === myPlayerNum) {
    setStatus(`Your turn! (${myPlayerNum === 1 ? "Red 🔴" : "Yellow 🟡"})`);
  } else {
    setStatus(`Waiting for ${opponentName}...`);
  }
}

function requestRematch() {
  resetBoardState();
  renderBoard();
  updateTurnStatus();
  if (gameMode === "p2p" && conn?.open) {
    conn.send({ type: "rematch" });
  }
}

function checkWin(r, c, p) {
  const dirs = [[0,1], [1,0], [1,1], [1,-1]];
  for (const [dr, dc] of dirs) {
    let count = 1;
    for (const sign of [1, -1]) {
      let nr = r + dr * sign, nc = c + dc * sign;
      while (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && board[nr][nc] === p) {
        count++;
        nr += dr * sign;
        nc += dc * sign;
      }
    }
    if (count >= 4) return true;
  }
  return false;
}
