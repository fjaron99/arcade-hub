
import React, { useState, useEffect, useMemo } from "react";
import "./styles.css";

/* =========================================
   BOARDROOM GAME LIST
========================================= */

const games = [
  { id: "chess", name: "Chess", icon: "♟", description: "The classic strategy game", players: "2 Players" },
  { id: "checkers", name: "Checkers", icon: "🔴", description: "Jump, capture and conquer", players: "2 Players" },
  { id: "connect4", name: "Connect Four", icon: "🔵", description: "Connect four pieces to win", players: "2 Players" },
  { id: "tictactoe", name: "Tic Tac Toe", icon: "⭕", description: "A quick game of strategy", players: "2 Players" }
];

const START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const PIECES = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟"
};

const KNIGHT_DIRS = [-33, -31, -18, -14, 14, 18, 31, 33];
const BISHOP_DIRS = [-17, -15, 15, 17];
const ROOK_DIRS = [-16, -1, 1, 16];
const KING_DIRS = [-17, -16, -15, -1, 1, 15, 16, 17];

const inside = square =>
  square >= 0 && square < 128 && !(square & 0x88);

const colorOf = piece => {
  if (!piece || piece === ".") return 0;
  return piece === piece.toUpperCase() ? 1 : -1;
};

const squareName = square =>
  "abcdefgh"[square & 7] + (8 - (square >> 4));

const squareIndex = name =>
  (8 - Number(name[1])) * 16 + "abcdefgh".indexOf(name[0]);

const moveKey = move =>
  squareName(move.from) + squareName(move.to) +
  (move.promotion || "");

function parseFEN(fen) {
  const fields = fen.trim().split(/\s+/);
  const rows = fields[0].split("/");
  const board = Array(128).fill(".");

  if (
    rows.length !== 8 ||
    !/^[wb]$/.test(fields[1]) ||
    !/^(?:-|K?Q?k?q?)$/.test(fields[2]) ||
    !/^(?:-|[a-h][36])$/.test(fields[3])
  ) {
    throw new Error("Invalid chess starting position.");
  }

  rows.forEach((row, rank) => {
    let file = 0;

    for (const char of row) {
      if (/^[1-8]$/.test(char)) {
        file += Number(char);
      } else {
        if (!/^[prnbqkPRNBQK]$/.test(char) || file >= 8) {
          throw new Error("Invalid chess piece.");
        }

        board[rank * 16 + file] = char;
        file++;
      }
    }

    if (file !== 8) throw new Error("Invalid chess row.");
  });

  if (
    board.filter(piece => piece === "K").length !== 1 ||
    board.filter(piece => piece === "k").length !== 1
  ) {
    throw new Error("A chess game needs one king of each color.");
  }

  return {
    board,
    turn: fields[1] === "w" ? 1 : -1,
    castle: fields[2] === "-" ? "" : fields[2],
    ep: fields[3] === "-" ? -1 : squareIndex(fields[3]),
    halfmove: Number(fields[4] || 0),
    fullmove: Number(fields[5] || 1),
    lastMove: null
  };
}

/* =========================================
   CHESS ATTACK DETECTION
========================================= */

function isAttacked(position, target, attackingColor) {
  const board = position.board;

  for (let from = 0; from < 128; from++) {
    if (!inside(from)) continue;

    const piece = board[from];

    if (colorOf(piece) !== attackingColor) continue;

    const type = piece.toLowerCase();

    if (type === "p") {
      const direction = -16 * attackingColor;

      if (
        target === from + direction - 1 ||
        target === from + direction + 1
      ) {
        return true;
      }

      continue;
    }

    const directions =
      type === "n" ? KNIGHT_DIRS :
      type === "b" ? BISHOP_DIRS :
      type === "r" ? ROOK_DIRS :
      type === "q" ? [...BISHOP_DIRS, ...ROOK_DIRS] :
      KING_DIRS;

    for (const direction of directions) {
      let square = from + direction;

      while (inside(square)) {
        if (square === target) return true;

        if (board[square] !== "." || type === "n" || type === "k") {
          break;
        }

        square += direction;
      }
    }
  }

  return false;
}

function isInCheck(position, color = position.turn) {
  const king = position.board.indexOf(color === 1 ? "K" : "k");

  return king < 0 || isAttacked(position, king, -color);
}

/* =========================================
   CHESS MOVE ENGINE
========================================= */

function applyMove(position, move) {
  const board = position.board.slice();
  const piece = board[move.from];
  const captured = board[move.to];

  let castle = position.castle;

  board[move.from] = ".";
  board[move.to] = move.promotion
    ? (position.turn === 1
        ? move.promotion.toUpperCase()
        : move.promotion)
    : piece;

  if (move.enPassant) {
    board[move.to + 16 * position.turn] = ".";
  }

  if (move.castling) {
    const rookFrom = move.to > move.from
      ? move.from + 3
      : move.from - 4;

    const rookTo = move.to > move.from
      ? move.from + 1
      : move.from - 1;

    board[rookTo] = board[rookFrom];
    board[rookFrom] = ".";
  }

  if (piece === "K") castle = castle.replace(/[KQ]/g, "");
  if (piece === "k") castle = castle.replace(/[kq]/g, "");

  const rookRights = {
    119: "K",
    112: "Q",
    7: "k",
    0: "q"
  };

  if (piece.toLowerCase() === "r") {
    castle = castle.replace(rookRights[move.from] || "", "");
  }

  if (captured.toLowerCase() === "r") {
    castle = castle.replace(rookRights[move.to] || "", "");
  }

  return {
    board,
    turn: -position.turn,
    castle,
    ep:
      piece.toLowerCase() === "p" &&
      Math.abs(move.to - move.from) === 32
        ? (move.from + move.to) / 2
        : -1,
    halfmove:
      piece.toLowerCase() === "p" ||
      captured !== "." ||
      move.enPassant
        ? 0
        : position.halfmove + 1,
    fullmove:
      position.fullmove + (position.turn === -1 ? 1 : 0),
    lastMove: {
      from: move.from,
      to: move.to
    }
  };
}

function generatePseudoMoves(position) {
  const board = position.board;
  const moves = [];

  const addMove = (from, to, extra = {}) => {
    if (board[to].toLowerCase() === "k") return;

    const type = board[from].toLowerCase();

    if (
      type === "p" &&
      ((to >> 4) === 0 || (to >> 4) === 7)
    ) {
      for (const promotion of ["q", "r", "b", "n"]) {
        moves.push({ from, to, promotion, ...extra });
      }
    } else {
      moves.push({ from, to, ...extra });
    }
  };

  for (let from = 0; from < 128; from++) {
    if (!inside(from)) continue;

    const piece = board[from];

    if (colorOf(piece) !== position.turn) continue;

    const type = piece.toLowerCase();

    if (type === "p") {
      const direction = -16 * position.turn;
      const one = from + direction;

      if (inside(one) && board[one] === ".") {
        addMove(from, one);

        const two = one + direction;
        const startingRank = position.turn === 1 ? 6 : 1;

        if (
          (from >> 4) === startingRank &&
          inside(two) &&
          board[two] === "."
        ) {
          addMove(from, two);
        }
      }

      for (const side of [-1, 1]) {
        const target = one + side;

        if (!inside(target)) continue;

        if (colorOf(board[target]) === -position.turn) {
          addMove(from, target);
        } else if (
          target === position.ep &&
          board[target] === "." &&
          board[target + 16 * position.turn] ===
            (position.turn === 1 ? "p" : "P")
        ) {
          addMove(from, target, { enPassant: true });
        }
      }

      continue;
    }

    const directions =
      type === "n" ? KNIGHT_DIRS :
      type === "b" ? BISHOP_DIRS :
      type === "r" ? ROOK_DIRS :
      type === "q" ? [...BISHOP_DIRS, ...ROOK_DIRS] :
      KING_DIRS;

    for (const direction of directions) {
      let target = from + direction;

      while (inside(target)) {
        if (colorOf(board[target]) === position.turn) break;

        addMove(from, target);

        if (
          board[target] !== "." ||
          type === "n" ||
          type === "k"
        ) {
          break;
        }

        target += direction;
      }
    }

    if (type === "k") {
      const home = position.turn === 1 ? 116 : 4;

      if (from !== home || isInCheck(position)) continue;

      const kingSide = position.turn === 1 ? "K" : "k";
      const queenSide = position.turn === 1 ? "Q" : "q";
      const rook = position.turn === 1 ? "R" : "r";

      if (
        position.castle.includes(kingSide) &&
        board[from + 3] === rook &&
        board[from + 1] === "." &&
        board[from + 2] === "." &&
        !isAttacked(position, from + 1, -position.turn) &&
        !isAttacked(position, from + 2, -position.turn)
      ) {
        addMove(from, from + 2, { castling: true });
      }

      if (
        position.castle.includes(queenSide) &&
        board[from - 4] === rook &&
        board[from - 1] === "." &&
        board[from - 2] === "." &&
        board[from - 3] === "." &&
        !isAttacked(position, from - 1, -position.turn) &&
        !isAttacked(position, from - 2, -position.turn)
      ) {
        addMove(from, from - 2, { castling: true });
      }
    }
  }

  return moves;
}

function legalMoves(position) {
  return generatePseudoMoves(position).filter(move => {
    const next = applyMove(position, move);
    return !isInCheck(next, position.turn);
  });
}

/* =========================================
   GAME STATUS AND DRAW RULES
========================================= */

function positionKey(position) {
  return (
    position.board.join("") +
    position.turn +
    position.castle +
    (position.ep >= 0 &&
    legalMoves(position).some(move => move.enPassant)
      ? position.ep
      : "-")
  );
}

function insufficientMaterial(position) {
  const pieces = [];

  for (let i = 0; i < 128; i++) {
    if (!inside(i)) continue;

    const piece = position.board[i];

    if (piece !== "." && !["k", "K"].includes(piece)) {
      pieces.push({
        type: piece.toLowerCase(),
        color: ((i >> 4) + (i & 7)) % 2
      });
    }
  }

  if (pieces.length === 0) return true;

  if (
    pieces.length === 1 &&
    ["b", "n"].includes(pieces[0].type)
  ) {
    return true;
  }

  return (
    pieces.length > 0 &&
    pieces.every(piece => piece.type === "b") &&
    new Set(pieces.map(piece => piece.color)).size === 1
  );
}

function getGameStatus(history) {
  const position = history[history.length - 1];
  const moves = legalMoves(position);
  const check = isInCheck(position);

  const key = positionKey(position);
  const repetitions = history.filter(
    item => positionKey(item) === key
  ).length;

  if (moves.length === 0) {
    return {
      finished: true,
      message: check
        ? `Checkmate! ${position.turn === 1 ? "Black" : "White"} wins.`
        : "Draw by stalemate."
    };
  }

  if (insufficientMaterial(position)) {
    return { finished: true, message: "Draw by insufficient material." };
  }

  if (position.halfmove >= 150 || repetitions >= 5) {
    return {
      finished: true,
      message: position.halfmove >= 150
        ? "Draw by the 75-move rule."
        : "Draw by fivefold repetition."
    };
  }

  return {
    finished: false,
    message:
      (position.turn === 1 ? "White" : "Black") +
      " to move" +
      (check ? " — Check!" : ""),
    claim:
      repetitions >= 3
        ? "Threefold repetition"
        : position.halfmove >= 100
          ? "50-move rule"
          : ""
  };
}

function moveLabel(position, move) {
  const number = position.fullmove +
    (position.turn === 1 ? "." : "...");

  return number + " " + moveKey(move);
}

/* =========================================
   CHESS BOARD COMPONENT
========================================= */

function ChessGame({ mode, onBack }) {
  const [history, setHistory] = useState(() => [parseFEN(START_FEN)]);
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const [claimedDraw, setClaimedDraw] = useState(false);
  const [computerThinking, setComputerThinking] = useState(false);
  const [error, setError] = useState("");

  const position = history[history.length - 1];

  const moves = useMemo(
    () => legalMoves(position),
    [position]
  );

  const status = useMemo(
    () => getGameStatus(history),
    [history]
  );

  const finished = status.finished || claimedDraw;

  const selectedMoves = selected === null
    ? []
    : moves.filter(move => move.from === selected);

  const destinations = selectedMoves.map(move => move.to);

  const moveHistory = useMemo(() => {
    const result = [];

    for (let i = 1; i < history.length; i++) {
      const previous = history[i - 1];
      const current = history[i];

      const move = current.lastMove;

      if (!move) continue;

      const label = previous.fullmove +
        (previous.turn === 1 ? "." : "...");

      const notation =
        squareName(move.from) + squareName(move.to);

      if (previous.turn === 1) {
        result.push({
          number: previous.fullmove,
          white: notation,
          black: ""
        });
      } else {
        const last = result[result.length - 1];

        if (last && last.number === previous.fullmove) {
          last.black = notation;
        }
      }
    }

    return result;
  }, [history]);

  function playMove(move) {
    if (finished || computerThinking) return;

    const next = applyMove(position, move);

    setHistory(previous => [...previous, next]);
    setSelected(null);
    setPromotion(null);
    setClaimedDraw(false);
    setError("");
  }

  function handleSquareClick(square) {
    if (finished || promotion || computerThinking) return;

    if (mode === "computer" && position.turn === -1) {
      return;
    }

    const piece = position.board[square];

    if (
      selected === null &&
      colorOf(piece) === position.turn
    ) {
      setSelected(square);
      setError("");
      return;
    }

    if (selected !== null) {
      if (square === selected) {
        setSelected(null);
        return;
      }

      if (colorOf(piece) === position.turn) {
        setSelected(square);
        return;
      }

      const possible = moves.filter(
        move => move.from === selected && move.to === square
      );

      if (possible.length > 1) {
        setPromotion(possible);
        return;
      }

      if (possible.length === 1) {
        playMove(possible[0]);
        return;
      }

      setError("That move is not legal. Choose a highlighted square.");
    }
  }

  function undoMove() {
    if (history.length <= 1) return;

    let removeCount = 1;

    if (
      mode === "computer" &&
      position.turn === 1 &&
      history.length >= 3
    ) {
      removeCount = 2;
    }

    setHistory(previous =>
      previous.slice(0, Math.max(1, previous.length - removeCount))
    );

    setSelected(null);
    setPromotion(null);
    setClaimedDraw(false);
    setError("");
  }

  function restartGame() {
    setHistory([parseFEN(START_FEN)]);
    setSelected(null);
    setPromotion(null);
    setClaimedDraw(false);
    setComputerThinking(false);
    setError("");
  }

  useEffect(() => {
    if (
      mode !== "computer" ||
      position.turn !== -1 ||
      finished ||
      promotion
    ) {
      return;
    }

    const available = legalMoves(position);

    if (available.length === 0) return;

    setComputerThinking(true);

    const timer = setTimeout(() => {
      const choice =
        available[Math.floor(Math.random() * available.length)];

      setHistory(previous => [
        ...previous,
        applyMove(previous[previous.length - 1], choice)
      ]);

      setComputerThinking(false);
      setSelected(null);
    }, 650);

    return () => clearTimeout(timer);
  }, [position, mode, finished, promotion]);

  const statusMessage = claimedDraw
    ? "Draw claimed."
    : computerThinking
      ? "Computer is thinking..."
      : status.message;

  return (
    <div className="chess-game">
      <div className="chess-header">
        <div>
          <span className="eyebrow">BOARDROOM CHESS</span>
          <h2>Chess</h2>
          <p>{statusMessage}</p>
        </div>

        <button className="secondary-button" onClick={onBack}>
          ← Back to Games
        </button>
      </div>

      <div className="chess-layout">
        <div className="chess-board-container">
          <div className="chess-player-label">
            <span>♚</span> Black
            {position.turn === -1 && !finished && (
              <strong> · Playing</strong>
            )}
          </div>

          <div className="chess-board">
            {Array.from({ length: 64 }, (_, index) => {
              const rank = Math.floor(index / 8);
              const file = index % 8;
              const square = rank * 16 + file;
              const piece = position.board[square];

              const light = (rank + file) % 2 === 0;
              const isSelected = selected === square;
              const isLastMove =
                position.lastMove &&
                (
                  position.lastMove.from === square ||
                  position.lastMove.to === square
                );

              const isTarget = destinations.includes(square);
              const isCapture = isTarget && piece !== ".";

              return (
                <button
                  type="button"
                  key={square}
                  className={[
                    "chess-square",
                    light ? "light-square" : "dark-square",
                    isSelected ? "selected-square" : "",
                    isLastMove ? "last-move-square" : ""
                  ].join(" ")}
                  onClick={() => handleSquareClick(square)}
                  aria-label={
                    squareName(square) +
                    (piece !== "." ? " " + piece : "")
                  }
                >
                  {piece !== "." && (
                    <span
                      className={
                        "chess-piece " +
                        (colorOf(piece) === 1
                          ? "white-piece"
                          : "black-piece")
                      }
                    >
                      {PIECES[piece]}
                    </span>
                  )}

                  {isTarget && (
                    <span
                      className={
                        isCapture
                          ? "move-indicator capture-indicator"
                          : "move-indicator"
                      }
                    />
                  )}

                  {file === 0 && (
                    <span className="rank-label">
                      {8 - rank}
                    </span>
                  )}

                  {rank === 7 && (
                    <span className="file-label">
                      {"abcdefgh"[file]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="chess-player-label bottom-player">
            <span>♔</span> White
            {position.turn === 1 && !finished && (
              <strong> · Playing</strong>
            )}
          </div>
        </div>

        <aside className="chess-sidebar">
          <div className="chess-control-panel">
            <h3>Game controls</h3>

            <div className="chess-buttons">
              <button
                className="primary-button"
                onClick={undoMove}
                disabled={history.length <= 1}
              >
                ↶ Undo
              </button>

              <button
                className="secondary-button"
                onClick={restartGame}
              >
                ↻ Restart
              </button>
            </div>

            {status.claim && !finished && (
              <button
                className="secondary-button draw-button"
                onClick={() => setClaimedDraw(true)}
              >
                Claim draw: {status.claim}
              </button>
            )}
          </div>

          <div className="move-history-panel">
            <h3>Move history</h3>

            <div className="move-history-list">
              {moveHistory.length === 0 ? (
                <p className="empty-history">
                  Your moves will appear here.
                </p>
              ) : (
                moveHistory.map((move, index) => (
                  <div className="move-history-row" key={index}>
                    <span>{move.number}.</span>
                    <span>{move.white}</span>
                    <span>{move.black}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {promotion && (
            <div className="promotion-panel">
              <h3>Choose your promotion</h3>

              <div className="promotion-options">
                {promotion.map(move => (
                  <button
                    key={move.promotion}
                    onClick={() => playMove(move)}
                    aria-label={"Promote to " + move.promotion}
                  >
                    {PIECES[
                      position.turn === 1
                        ? move.promotion.toUpperCase()
                        : move.promotion
                    ]}
                  </button>
                ))}
              </div>

              <button
                className="secondary-button"
                onClick={() => setPromotion(null)}
              >
                Cancel
              </button>
            </div>
          )}

          <div className="chess-help">
            <h3>How to play</h3>
            <p>Select one of your pieces to see its legal moves. Select a highlighted square to move.</p>
            <p>
              {mode === "computer"
                ? "You play White against the computer."
                : "Two players can take turns on this board."}
            </p>

            {error && (
              <p className="chess-error">{error}</p>
            )}

            {finished && (
              <p className="chess-result">{statusMessage}</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* =========================================
   MAIN BOARDROOM WEBSITE
========================================= */

function App() {
  const [selectedGame, setSelectedGame] = useState(null);
  const [mode, setMode] = useState("computer");
  const [roomCode, setRoomCode] = useState("");
  const [message, setMessage] = useState("");

  function startGame(game) {
    setSelectedGame(game);
    setMessage("");
  }

  function createRoom() {
    const code = Math.random()
      .toString(36)
      .substring(2, 7)
      .toUpperCase();

    setRoomCode(code);
    setMessage(
      "Your room code is " + code +
      ". Online multiplayer requires a connected game server."
    );
  }

  function joinRoom() {
    if (roomCode.trim().length < 4) {
      setMessage("Please enter a valid room code.");
      return;
    }

    setMessage(
      "Room " + roomCode.toUpperCase() +
      " is not connected to a multiplayer server yet."
    );
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <span className="brand-icon">♜</span>
          <span>BOARDROOM</span>
        </div>

        <nav>
          <a href="#games">Games</a>
          <a href="#play">Play Online</a>
          <a href="#about">About</a>
        </nav>

        <button className="profile-button">
          Guest Player
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">
              YOUR NEXT MOVE STARTS HERE
            </span>

            <h1>
              Think. Play.<br />
              <span>Outsmart.</span>
            </h1>

            <p>
              Your place for classic board games, friendly competition,
              and unforgettable matches.
            </p>

            <div className="hero-actions">
              <a className="primary-button" href="#games">
                Explore Games
              </a>

              <a className="secondary-button" href="#play">
                Play Online
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>04</strong>
                <span>Classic games</span>
              </div>

              <div>
                <strong>02</strong>
                <span>Ways to play</span>
              </div>

              <div>
                <strong>∞</strong>
                <span>Ways to win</span>
              </div>
            </div>
          </div>

          <div className="hero-art">
            <div className="glow"></div>

            <div className="floating-piece piece-one">♞</div>
            <div className="floating-piece piece-two">♛</div>
            <div className="floating-piece piece-three">♜</div>

            <div className="chess-board">
              {Array.from({ length: 64 }, (_, i) => {
                const row = Math.floor(i / 8);
                const col = i % 8;

                const pieces = [
                  "♜", "♞", "♝", "♛", "♚", "♝", "♞", "♜",
                  "♟", "♟", "♟", "♟", "♟", "♟", "♟", "♟",
                  "", "", "", "", "", "", "", "",
                  "", "", "", "", "", "", "", "",
                  "", "", "", "", "", "", "", "",
                  "", "", "", "", "", "", "", "",
                  "♙", "♙", "♙", "♙", "♙", "♙", "♙", "♙",
                  "♖", "♘", "♗", "♕", "♔", "♗", "♘", "♖"
                ];

                return (
                  <div
                    key={i}
                    className={
                      (row + col) % 2 === 0
                        ? "light-square"
                        : "dark-square"
                    }
                  >
                    {pieces[i]}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="games-section" id="games">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PICK YOUR CHALLENGE</span>
              <h2>Choose your game</h2>
              <p>Four classics. Endless competition.</p>
            </div>
          </div>

          <div className="game-grid">
            {games.map(game => (
              <article className="game-card" key={game.id}>
                <div className={"game-icon " + game.id}>
                  {game.icon}
                </div>

                <span className="game-players">
                  {game.players}
                </span>

                <h3>{game.name}</h3>
                <p>{game.description}</p>

                <button onClick={() => startGame(game)}>
                  Play now <span>→</span>
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="play-section" id="play">
          <div className="play-panel">
            <div>
              <span className="eyebrow">PLAY YOUR WAY</span>

              <h2>
                Every move is better<br />
                with a rival.
              </h2>

              <p>
                Challenge the computer or create a private room
                to play with a friend.
              </p>
            </div>

            <div className="mode-options">
              <button
                className={
                  mode === "computer"
                    ? "mode-card active"
                    : "mode-card"
                }
                onClick={() => setMode("computer")}
              >
                <span>🤖</span>
                <strong>Vs Computer</strong>
                <small>Practice your strategy</small>
              </button>

              <button
                className={
                  mode === "friend"
                    ? "mode-card active"
                    : "mode-card"
                }
                onClick={() => setMode("friend")}
              >
                <span>🌐</span>
                <strong>Play Online</strong>
                <small>Challenge a friend</small>
              </button>
            </div>

            {mode === "friend" && (
              <div className="room-controls">
                <button
                  className="primary-button"
                  onClick={createRoom}
                >
                  Create Room
                </button>

                <input
                  value={roomCode}
                  onChange={event => setRoomCode(event.target.value)}
                  placeholder="Enter room code"
                />

                <button
                  className="secondary-button"
                  onClick={joinRoom}
                >
                  Join Room
                </button>
              </div>
            )}

            {message && (
              <p className="status-message">{message}</p>
            )}
          </div>
        </section>

        {selectedGame && (
          <section className="game-modal">
            <div className="game-modal-content">
              <button
                className="close-button"
                onClick={() => setSelectedGame(null)}
              >
                ✕
              </button>

              {selectedGame.id === "chess" ? (
                <ChessGame
                  mode={mode === "computer" ? "computer" : "friend"}
                  onBack={() => setSelectedGame(null)}
                />
              ) : (
                <>
                  <span className="eyebrow">GAME SELECTED</span>

                  <div className="large-game-icon">
                    {selectedGame.icon}
                  </div>

                  <h2>{selectedGame.name}</h2>
                  <p>{selectedGame.description}</p>

                  <p className="coming-soon">
                    Your {selectedGame.name} game is coming next.
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => setSelectedGame(null)}
                  >
                    Back to Games
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        <section className="about-section" id="about">
          <span className="eyebrow">WELCOME TO BOARDROOM</span>

          <h2>Good games. Great minds.</h2>

          <p>
            Whether you're mastering chess, planning your next
            checkers move, or challenging a friend, there's always
            another game waiting.
          </p>
        </section>
      </main>

      <footer>
        <div className="brand">
          <span className="brand-icon">♜</span>
          BOARDROOM
        </div>

        <p>
          Make your move. © {new Date().getFullYear()} Boardroom.
        </p>
      </footer>
    </div>
  );
}

export default App;
