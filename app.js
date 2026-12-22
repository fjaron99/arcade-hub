
"use strict";

const $ = id => document.getElementById(id);

let username = localStorage.getItem("gamehub_username") || "Guest";
$("usernameDisplay").textContent = username;

const homeScreen = $("homeScreen");
const chessScreen = $("chessScreen");
const boardElement = $("chessboard");

let game;
let mode = "bot";
let playerColor = "w";
let difficulty = 2;
let flipped = false;
let selectedSquare = null;
let legalTargets = [];
let lastMove = null;
let gameFinished = false;
let botThinking = false;
let peer = null;
let connection = null;
let onlineConnected = false;
let myOnlineColor = null;

const PIECES = {
  wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙",
  bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟"
};

function showHome() {
  homeScreen.hidden = false;
  chessScreen.hidden = true;
  closeConnection();
}

function showChess() {
  homeScreen.hidden = true;
  chessScreen.hidden = false;
  startBotGame();
}

$("homeLink").addEventListener("click", e => {
  e.preventDefault();
  showHome();
});

$("backHomeBtn").addEventListener("click", showHome);

$("changeNameBtn").addEventListener("click", () => {
  const name = prompt("Enter your username:", username);
  if (name && name.trim()) {
    username = name.trim().slice(0, 20);
    localStorage.setItem("gamehub_username", username);
    $("usernameDisplay").textContent = username;
    $("myName").textContent = username;
  }
});

document.querySelectorAll(".play-game").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.game === "chess") showChess();
  });
});

/* CHESS ENGINE */

function createGame() {
  if (typeof Chess !== "function") {
    $("gameStatus").textContent = "Chess library failed to load. Check your internet connection.";
    return false;
  }

  game = new Chess();
  return true;
}

function renderBoard() {
  if (!game) return;

  boardElement.innerHTML = "";
  const board = game.board();

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const row = flipped ? 7-r : r;
      const col = flipped ? 7-c : c;
      const squareName = "abcdefgh"[col] + (8-row);
      const piece = board[row][col];

      const square = document.createElement("button");
      square.type = "button";
      square.className = "square " +
        ((row + col) % 2 === 0 ? "light" : "dark");

      square.setAttribute("aria-label", squareName);

      if (piece) {
        square.textContent = PIECES[piece.color + piece.type];
        square.style.color = piece.color === "w" ? "white" : "#111";
      }

      if (selectedSquare === squareName) {
        square.classList.add("selected");
      }

      if (legalTargets.includes(squareName)) {
        square.classList.add("legal");
        if (piece) square.classList.add("capture");
      }

      if (lastMove &&
          (lastMove.from === squareName || lastMove.to === squareName)) {
        square.classList.add("last-move");
      }

      square.addEventListener("click", () => {
        handleSquareClick(squareName);
      });

      boardElement.appendChild(square);
    }
  }

  updateInformation();
}

function canPlay() {
  if (!game || gameFinished || game.game_over()) return false;

  if (mode === "bot") {
    return game.turn() === playerColor && !botThinking;
  }

  return mode === "online" &&
    onlineConnected &&
    game.turn() === myOnlineColor;
}

function handleSquareClick(square) {
  if (!canPlay()) return;

  const piece = game.get(square);

  if (selectedSquare && legalTargets.includes(square)) {
    const candidates = game.moves({
      square: selectedSquare,
      verbose: true
    }).filter(m => m.to === square);

    let promotion = "q";

    if (candidates.some(m => m.promotion)) {
      const choice = (prompt("Promote to Q, R, B or N:", "q") || "q").toLowerCase();
      promotion = ["q","r","b","n"].includes(choice) ? choice : "q";
    }

    const move = game.move({
      from: selectedSquare,
      to: square,
      promotion
    });

    selectedSquare = null;
    legalTargets = [];

    if (move) finishMove(move);
    return;
  }

  if (piece && piece.color === game.turn()) {
    selectedSquare = square;
    legalTargets = game.moves({
      square,
      verbose: true
    }).map(m => m.to);
  } else {
    selectedSquare = null;
    legalTargets = [];
  }

  renderBoard();
}

function finishMove(move, sendOnline = true) {
  lastMove = {from: move.from, to: move.to};

  renderBoard();
  updateStatus();

  if (sendOnline && mode === "online" && connection && onlineConnected) {
    connection.send({
      type: "move",
      move: {
        from: move.from,
        to: move.to,
        promotion: move.promotion || "q"
      }
    });
  }

  if (mode === "bot" && !game.game_over() &&
      game.turn() !== playerColor) {
    setTimeout(makeBotMove, 350);
  }
}

/* GAME INFORMATION */

function updateInformation() {
  if (!game) return;

  $("turnDisplay").textContent =
    game.turn() === "w" ? "White" : "Black";

  $("moveCount").textContent =
    Math.ceil(game.history().length / 2);

  $("opponentType").textContent =
    mode === "bot" ? "Computer" :
    onlineConnected ? "Friend" : "Waiting";

  $("myName").textContent = username;

  $("opponentName").textContent =
    mode === "bot" ? "Computer" :
    onlineConnected ? "Friend" : "Waiting for friend";
}

function updateStatus() {
  if (!game) return;

  let message;

  if (game.in_checkmate()) {
    message = "Checkmate! " +
      (game.turn() === "w" ? "Black" : "White") + " wins!";
    gameFinished = true;
  } else if (game.in_draw()) {
    message = "Game over! Draw.";
    gameFinished = true;
  } else if (game.in_check()) {
    message = "Check! " +
      (game.turn() === "w" ? "White" : "Black") + " to move.";
  } else {
    message = (game.turn() === "w" ? "White" : "Black") + " to move.";
  }

  $("gameStatus").textContent = message;
  updateInformation();
}

/* COMPUTER OPPONENT */

const VALUES = {
  p:100, n:320, b:335, r:500, q:900, k:20000
};

function evaluateBoard(color) {
  let score = 0;

  game.board().forEach(row => {
    row.forEach(piece => {
      if (!piece) return;
      score += piece.color === color
        ? VALUES[piece.type]
        : -VALUES[piece.type];
    });
  });

  return score;
}

function minimax(depth, alpha, beta, color) {
  if (game.in_checkmate()) {
    return game.turn() === color
      ? -100000-depth
      : 100000+depth;
  }

  if (depth === 0 || game.game_over()) {
    return evaluateBoard(color);
  }

  const moves = game.moves({verbose:true});
  const maximizing = game.turn() === color;
  let best = maximizing ? -Infinity : Infinity;

  for (const move of moves) {
    game.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion || "q"
    });

    const score = minimax(depth-1, alpha, beta, color);
    game.undo();

    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }

    if (beta <= alpha) break;
  }

  return best;
}

function makeBotMove() {
  if (mode !== "bot" || gameFinished ||
      game.game_over() || game.turn() === playerColor) return;

  botThinking = true;
  renderBoard();

  const color = game.turn();
  const moves = game.moves({verbose:true});
  let bestMove = null;
  let bestScore = -Infinity;

  if (difficulty === 1) {
    bestMove = moves[Math.floor(Math.random()*moves.length)];
  } else {
    for (const move of moves) {
      game.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion || "q"
      });

      const score = minimax(
        difficulty-1, -Infinity, Infinity, color
      );

      game.undo();

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
  }

  if (bestMove) {
    const move = game.move({
      from: bestMove.from,
      to: bestMove.to,
      promotion: bestMove.promotion || "q"
    });

    lastMove = {from:move.from, to:move.to};
  }

  botThinking = false;
  renderBoard();
  updateStatus();
}

/* START GAME */

function startBotGame() {
  closeConnection();

  if (!createGame()) return;

  mode = "bot";
  difficulty = Number($("difficulty").value);
  playerColor = $("playerColor").value;
  flipped = playerColor === "b";

  selectedSquare = null;
  legalTargets = [];
  lastMove = null;
  gameFinished = false;
  botThinking = false;

  $("botSettings").hidden = false;
  $("onlinePanel").hidden = true;

  renderBoard();
  updateStatus();

  if (playerColor === "b") {
    setTimeout(makeBotMove, 400);
  }
}

/* ONLINE FRIEND GAMES */

function closeConnection() {
  onlineConnected = false;
  myOnlineColor = null;
  connection = null;

  if (peer) {
    peer.destroy();
    peer = null;
  }
}

function setupConnection(conn) {
  connection = conn;

  conn.on("open", () => {
    onlineConnected = true;
    $("connectionStatus").textContent = "Friend connected!";

    if (myOnlineColor === "w") {
      conn.send({type:"initial", fen:game.fen()});
    }

    renderBoard();
  });

  conn.on("data", data => {
    if (!data || typeof data !== "object") return;

    if (data.type === "initial" && myOnlineColor === "b") {
      if (game.load(data.fen)) {
        renderBoard();
        updateStatus();
      }
      return;
    }

    if (data.type === "move") {
      if (gameFinished || game.turn() === myOnlineColor) return;

      const move = game.move(data.move);
      if (!move) return;

      lastMove = {from:move.from, to:move.to};
      renderBoard();
      updateStatus();
      return;
    }

    if (data.type === "restart") {
      game.reset();
      lastMove = null;
      gameFinished = false;
      renderBoard();
      updateStatus();
      return;
    }

    if (data.type === "resign") {
      gameFinished = true;
      $("gameStatus").textContent = "Your opponent resigned. You win!";
    }
  });

  conn.on("close", () => {
    onlineConnected = false;
    $("connectionStatus").textContent = "Friend disconnected.";
    renderBoard();
  });

  conn.on("error", error => {
    console.error(error);
    $("connectionStatus").textContent = "Connection error.";
  });
}

function createRoom() {
  closeConnection();

  if (typeof Peer !== "function") {
    alert("PeerJS failed to load.");
    return;
  }

  mode = "online";
  myOnlineColor = "w";
  playerColor = "w";
  flipped = false;

  game.reset();
  lastMove = null;
  gameFinished = false;

  const id = "chess-" + Math.random().toString(36).slice(2,12);

  $("roomInfo").hidden = false;
  $("roomInput").value = id;

  $("inviteLink").value =
    location.origin + location.pathname +
    "?room=" + encodeURIComponent(id);

  $("connectionStatus").textContent = "Creating room...";

  peer = new Peer(id);

  peer.on("open", () => {
    $("connectionStatus").textContent = "Waiting for friend...";
    renderBoard();
  });

  peer.on("connection", conn => {
    if (connection && connection.open) {
      conn.close();
      return;
    }
    setupConnection(conn);
  });

  peer.on("error", error => {
    $("connectionStatus").textContent = "Room error: " + error.type;
  });

  renderBoard();
  updateStatus();
}

function joinRoom(id) {
  id = id.trim();

  if (!id) {
    alert("Enter a room ID.");
    return;
  }

  closeConnection();

  if (typeof Peer !== "function") {
    alert("PeerJS failed to load.");
    return;
  }

  mode = "online";
  myOnlineColor = "b";
  playerColor = "b";
  flipped = true;

  game.reset();
  lastMove = null;
  gameFinished = false;

  $("roomInfo").hidden = false;
  $("roomInput").value = id;
  $("connectionStatus").textContent = "Connecting...";

  peer = new Peer();

  peer.on("open", () => {
    setupConnection(peer.connect(id, {reliable:true}));
  });

  peer.on("error", error => {
    $("connectionStatus").textContent = "Connection error: " + error.type;
  });

  renderBoard();
}

/* BUTTONS */

$("startBotBtn").addEventListener("click", startBotGame);

$("gameMode").addEventListener("change", event => {
  closeConnection();
  mode = event.target.value;

  $("botSettings").hidden = mode !== "bot";
  $("onlinePanel").hidden = mode !== "online";

  if (mode === "bot") {
    startBotGame();
  } else {
    $("gameStatus").textContent =
      "Create a room or join a friend's room.";
  }
});

$("createRoomBtn").addEventListener("click", createRoom);

$("joinRoomBtn").addEventListener("click", () => {
  joinRoom($("roomInput").value);
});

$("copyLinkBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("inviteLink").value);
    $("copyLinkBtn").textContent = "Copied!";
  } catch (error) {
    $("inviteLink").select();
    document.execCommand("copy");
    $("copyLinkBtn").textContent = "Copied!";
  }
});

$("newGameBtn").addEventListener("click", () => {
  if (mode === "bot") {
    startBotGame();
  } else if (onlineConnected && myOnlineColor === "w") {
    game.reset();
    lastMove = null;
    gameFinished = false;
    renderBoard();
    updateStatus();
    connection.send({type:"restart"});
  } else {
    alert("Only the room creator can restart an online game.");
  }
});

$("flipBtn").addEventListener("click", () => {
  flipped = !flipped;
  renderBoard();
});

$("undoBtn").addEventListener("click", () => {
  if (mode === "online") {
    alert("Undo is disabled during online games.");
    return;
  }

  if (botThinking || !game.history().length) return;

  game.undo();

  if (game.history().length && game.turn() !== playerColor) {
    game.undo();
  }

  lastMove = null;
  selectedSquare = null;
  legalTargets = [];
  gameFinished = false;

  renderBoard();
  updateStatus();
});

$("resignBtn").addEventListener("click", () => {
  if (gameFinished || !game) return;
  if (!confirm("Are you sure you want to resign?")) return;

  gameFinished = true;

  if (mode === "online" && connection && onlineConnected) {
    connection.send({type:"resign"});
  }

  $("gameStatus").textContent = "You resigned. Game over.";
});

/* INITIALIZE */

function initialize() {
  if (!createGame()) return;

  homeScreen.hidden = false;
  chessScreen.hidden = true;

  const invitedRoom =
    new URLSearchParams(location.search).get("room");

  if (invitedRoom) {
    showChess();
    $("gameMode").value = "online";
    $("botSettings").hidden = true;
    $("onlinePanel").hidden = false;
    joinRoom(invitedRoom);
  }
}

initialize();
