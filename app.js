
"use strict";

const game = new Chess();
const $ = id => document.getElementById(id);

const PIECES = {
  wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙",
  bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟"
};

const VALUES = {
  p:100, n:320, b:335, r:500, q:900, k:20000
};

let username = localStorage.getItem("gamehub_username") || "Guest";
let mode = "bot";
let playerColor = "w";
let difficulty = 2;
let selectedSquare = null;
let legalTargets = [];
let flipped = false;
let botThinking = false;
let onlineConnected = false;
let myOnlineColor = null;
let peer = null;
let connection = null;
let lastMove = null;
let gameFinished = false;

$("usernameDisplay").textContent = username;
$("myName").textContent = username;

function renderBoard() {
  const board = game.board();
  boardElement.innerHTML = "";

  for (let dr = 0; dr < 8; dr++) {
    for (let dc = 0; dc < 8; dc++) {
      const row = flipped ? 7 - dr : dr;
      const col = flipped ? 7 - dc : dc;
      const name = "abcdefgh"[col] + (8-row);
      const piece = board[row][col];

      const square = document.createElement("button");
      square.className = "square " +
        ((row + col) % 2 === 0 ? "light" : "dark");

      square.dataset.square = name;
      square.textContent = piece
        ? PIECES[piece.color + piece.type]
        : "";

      square.style.color = piece && piece.color === "w"
        ? "#fff" : "#111";

      if (selectedSquare === name)
        square.classList.add("selected");

      if (legalTargets.includes(name)) {
        square.classList.add("legal");
        if (piece) square.classList.add("capture");
      }

      if (lastMove &&
          (lastMove.from === name || lastMove.to === name))
        square.classList.add("last-move");

      square.addEventListener("click", () => handleSquareClick(name));
      boardElement.appendChild(square);
    }
  }

  updateInformation();
}

function canPlay() {
  if (gameFinished || game.game_over()) return false;

  if (mode === "bot")
    return game.turn() === playerColor && !botThinking;

  if (mode === "online")
    return onlineConnected && game.turn() === myOnlineColor;

  return false;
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

function finishMove(move) {
  lastMove = { from: move.from, to: move.to };
  renderBoard();
  updateStatus();

  if (mode === "online" && connection && onlineConnected) {
    connection.send({
      type: "move",
      move: {
        from: move.from,
        to: move.to,
        promotion: move.promotion || "q"
      }
    });
  }

  if (mode === "bot" &&
      !game.game_over() &&
      game.turn() !== playerColor) {
    setTimeout(makeBotMove, 350);
  }
}

function updateInformation() {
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

  const whiteCaptured = [];
  const blackCaptured = [];

  game.history({verbose:true}).forEach(move => {
    if (!move.captured) return;
    const symbol = PIECES[
      (move.color === "w" ? "b" : "w") + move.captured
    ];

    (move.color === "w" ? whiteCaptured : blackCaptured)
      .push(symbol);
  });

  $("myCaptured").textContent =
    (playerColor === "w" ? whiteCaptured : blackCaptured).join(" ");

  $("opponentCaptured").textContent =
    (playerColor === "w" ? blackCaptured : whiteCaptured).join(" ");
}

function updateStatus() {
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

function evaluateBoard(color) {
  let score = 0;

  game.board().forEach(row => {
    row.forEach(piece => {
      if (!piece) return;

      const value = VALUES[piece.type];
      score += piece.color === color ? value : -value;
    });
  });

  return score;
}

function minimax(depth, alpha, beta, color) {
  if (game.in_checkmate())
    return game.turn() === color ? -100000-depth : 100000+depth;

  if (depth === 0 || game.game_over())
    return evaluateBoard(color);

  const moves = game.moves({verbose:true});
  const maximizing = game.turn() === color;
  let best = maximizing ? -Infinity : Infinity;

  for (const move of moves) {
    game.move({
      from:move.from,
      to:move.to,
      promotion:move.promotion || "q"
    });

    const score = minimax(depth-1, alpha, beta, color);
    game.undo();

    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha,best);
    } else {
      best = Math.min(best,score);
      beta = Math.min(beta,best);
    }

    if (beta <= alpha) break;
  }

  return best;
}

function makeBotMove() {
  if (mode !== "bot" || game.game_over() ||
      game.turn() === playerColor) return;

  botThinking = true;
  renderBoard();

  const color = game.turn();
  const moves = game.moves({verbose:true});
  let bestMove = null;
  let bestScore = -Infinity;

  moves.sort(() => Math.random() - 0.5);

  moves.forEach(move => {
    game.move({
      from:move.from,
      to:move.to,
      promotion:move.promotion || "q"
    });

    const score = minimax(
      difficulty-1,-Infinity,Infinity,color
    );

    game.undo();

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  });

  if (bestMove) {
    const move = game.move({
      from:bestMove.from,
      to:bestMove.to,
      promotion:bestMove.promotion || "q"
    });

    lastMove = {from:move.from,to:move.to};
  }

  botThinking = false;
  renderBoard();
  updateStatus();
}

function startBotGame() {
  closeOnlineConnection();

  mode = "bot";
  difficulty = Number($("difficulty").value);
  playerColor = $("playerColor").value;
  flipped = playerColor === "b";

  game.reset();
  selectedSquare = null;
  legalTargets = [];
  lastMove = null;
  gameFinished = false;
  botThinking = false;

  $("onlinePanel").hidden = true;
  $("botSettings").hidden = false;

  renderBoard();
  updateStatus();

  if (playerColor === "b")
    setTimeout(makeBotMove,400);
}

function closeOnlineConnection() {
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
    $("connectionStatus").textContent = "Connected!";

    if (myOnlineColor === "w") {
      conn.send({type:"initial",fen:game.fen()});
    }

    renderBoard();
  });

  conn.on("data", data => {
    if (data.type === "initial" && myOnlineColor === "b") {
      if (!game.load(data.fen)) return;
      renderBoard();
      updateStatus();
    }

    if (data.type === "move") {
      if (gameFinished || game.turn() === myOnlineColor) return;

      const move = game.move(data.move);
      if (!move) return;

      lastMove = {from:move.from,to:move.to};
      renderBoard();
      updateStatus();
    }

    if (data.type === "resign") {
      gameFinished = true;
      $("gameStatus").textContent = "Your opponent resigned. You win!";
    }

    if (data.type === "restart") {
      game.reset();
      lastMove = null;
      gameFinished = false;
      renderBoard();
      updateStatus();
    }
  });

  conn.on("close", () => {
    onlineConnected = false;
    $("connectionStatus").textContent = "Friend disconnected.";
    renderBoard();
  });
}

function createRoom() {
  closeOnlineConnection();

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
    location.origin + location.pathname + "?room=" + encodeURIComponent(id);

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
}

function joinRoom(id) {
  id = id.trim();
  if (!id) return alert("Enter a room ID.");

  closeOnlineConnection();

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
    setupConnection(peer.connect(id,{reliable:true}));
  });

  peer.on("error", error => {
    $("connectionStatus").textContent = "Connection error: " + error.type;
  });

  renderBoard();
}

$("changeNameBtn").onclick = () => {
  const name = prompt("Enter username:",username);
  if (name && name.trim()) {
    username = name.trim().slice(0,20);
    localStorage.setItem("gamehub_username",username);
    $("usernameDisplay").textContent = username;
    $("myName").textContent = username;
  }
};

$("gameMode").onchange = event => {
  closeOnlineConnection();
  mode = event.target.value;

  $("botSettings").hidden = mode !== "bot";
  $("onlinePanel").hidden = mode !== "online";

  renderBoard();
};

$("startBotBtn").onclick = startBotGame;
$("createRoomBtn").onclick = createRoom;

$("joinRoomBtn").onclick = () => {
  joinRoom($("roomInput").value);
};

$("copyLinkBtn").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("inviteLink").value);
    $("copyLinkBtn").textContent = "Copied!";
  } catch {
    $("inviteLink").select();
    document.execCommand("copy");
  }
};

$("flipBtn").onclick = () => {
  flipped = !flipped;
  renderBoard();
};

$("newGameBtn").onclick = () => {
  if (mode === "bot") {
    startBotGame();
  } else if (onlineConnected && myOnlineColor === "w") {
    game.reset();
    gameFinished = false;
    lastMove = null;
    connection.send({type:"restart"});
    renderBoard();
    updateStatus();
  } else {
    alert("The room creator must restart the online game.");
  }
};

$("undoBtn").onclick = () => {
  if (mode === "online") return alert("Undo is unavailable online.");
  if (botThinking) return;

  game.undo();

  if (game.history().length && game.turn() !== playerColor)
    game.undo();

  gameFinished = false;
  lastMove = null;
  selectedSquare = null;
  legalTargets = [];

  renderBoard();
  updateStatus();
};

$("resignBtn").onclick = () => {
  if (gameFinished) return;
  if (!confirm("Resign this game?")) return;

  gameFinished = true;

  if (mode === "online" && connection && onlineConnected)
    connection.send({type:"resign"});

  $("gameStatus").textContent = "You resigned. Game over.";
};

function initialize() {
  renderBoard();
  updateStatus();

  const room = new URLSearchParams(location.search).get("room");

  if (room) {
    $("gameMode").value = "online";
    $("botSettings").hidden = true;
    $("onlinePanel").hidden = false;
    joinRoom(room);
  } else {
    startBotGame();
  }
}

initialize();
