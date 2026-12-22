
import React, { useState } from "react";
import "./style.scss";

const games = [
  { id: "chess", name: "Chess", icon: "♟", description: "The classic strategy game", players: "2 Players" },
  { id: "checkers", name: "Checkers", icon: "🔴", description: "Jump, capture and conquer", players: "2 Players" },
  { id: "connect4", name: "Connect Four", icon: "🔵", description: "Connect four pieces to win", players: "2 Players" },
  { id: "tictactoe", name: "Tic Tac Toe", icon: "⭕", description: "A quick game of strategy", players: "2 Players" }
];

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
    const code = Math.random().toString(36).substring(2, 7).toUpperCase();
    setRoomCode(code);
    setMessage("Your room code is " + code);
  }

  function joinRoom() {
    if (roomCode.trim().length < 4) {
      setMessage("Please enter a valid room code.");
      return;
    }
    setMessage("Joining room " + roomCode.toUpperCase() + "... Connect a multiplayer server to enable online play.");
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

        <button className="profile-button">Guest Player</button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">YOUR NEXT MOVE STARTS HERE</span>
            <h1>Think. Play.<br /><span>Outsmart.</span></h1>
            <p>
              Your place for classic board games, friendly competition,
              and unforgettable matches.
            </p>

            <div className="hero-actions">
              <a className="primary-button" href="#games">Explore Games</a>
              <a className="secondary-button" href="#play">Play Online</a>
            </div>

            <div className="hero-stats">
              <div><strong>04</strong><span>Classic games</span></div>
              <div><strong>02</strong><span>Ways to play</span></div>
              <div><strong>∞</strong><span>Ways to win</span></div>
            </div>
          </div>

          <div className="hero-art">
            <div className="glow"></div>
            <div className="floating-piece piece-one">♞</div>
            <div className="floating-piece piece-two">♛</div>
            <div className="floating-piece piece-three">♜</div>
            <div className="chess-board">
              {Array.from({ length: 64 }, (_, i) => (
                <div key={i} className={(Math.floor(i / 8) + i % 8) % 2 === 0 ? "light-square" : "dark-square"}>
                  {i === 1 ? "♞" : i === 6 ? "♞" : i === 3 ? "♛" : i === 60 ? "♚" : ""}
                </div>
              ))}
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
            {games.map((game) => (
              <article className="game-card" key={game.id}>
                <div className={"game-icon " + game.id}>{game.icon}</div>
                <span className="game-players">{game.players}</span>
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
              <h2>Every move is better<br />with a rival.</h2>
              <p>Challenge the computer or create a private room to play with a friend.</p>
            </div>

            <div className="mode-options">
              <button
                className={mode === "computer" ? "mode-card active" : "mode-card"}
                onClick={() => setMode("computer")}
              >
                <span>🤖</span>
                <strong>Vs Computer</strong>
                <small>Practice your strategy</small>
              </button>

              <button
                className={mode === "friend" ? "mode-card active" : "mode-card"}
                onClick={() => setMode("friend")}
              >
                <span>🌐</span>
                <strong>Play Online</strong>
                <small>Challenge a friend</small>
              </button>
            </div>

            {mode === "friend" && (
              <div className="room-controls">
                <button className="primary-button" onClick={createRoom}>Create Room</button>
                <input
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder="Enter room code"
                />
                <button className="secondary-button" onClick={joinRoom}>Join Room</button>
              </div>
            )}

            {message && <p className="status-message">{message}</p>}
          </div>
        </section>

        {selectedGame && (
          <section className="game-modal">
            <div className="game-modal-content">
              <button className="close-button" onClick={() => setSelectedGame(null)}>✕</button>
              <span className="eyebrow">GAME SELECTED</span>
              <div className="large-game-icon">{selectedGame.icon}</div>
              <h2>{selectedGame.name}</h2>
              <p>{selectedGame.description}</p>
              <p className="coming-soon">
                Your {selectedGame.name} board will appear here once its game engine is connected.
              </p>
              <button className="primary-button" onClick={() => setSelectedGame(null)}>Back to Games</button>
            </div>
          </section>
        )}

        <section className="about-section" id="about">
          <span className="eyebrow">WELCOME TO BOARDROOM</span>
          <h2>Good games. Great minds.</h2>
          <p>
            Whether you're mastering chess, planning your next checkers move,
            or challenging a friend, there's always another game waiting.
          </p>
        </section>
      </main>

      <footer>
        <div className="brand"><span className="brand-icon">♜</span> BOARDROOM</div>
        <p>Make your move. © {new Date().getFullYear()} Boardroom.</p>
      </footer>
    </div>
  );
}

export default App;
