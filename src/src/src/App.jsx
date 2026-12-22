
import React, { useState } from "react";

const games = [
  {
    id: "chess",
    name: "Chess",
    icon: "♟",
    description: "The classic game of strategy and skill.",
    players: "2 Players",
  },
  {
    id: "checkers",
    name: "Checkers",
    icon: "🔴",
    description: "Jump, capture, and conquer.",
    players: "2 Players",
  },
  {
    id: "connect4",
    name: "Connect Four",
    icon: "🔵",
    description: "Connect four pieces to win.",
    players: "2 Players",
  },
  {
    id: "tictactoe",
    name: "Tic Tac Toe",
    icon: "⭕",
    description: "A quick game of strategy.",
    players: "2 Players",
  },
];

export default function App() {
  const [selectedGame, setSelectedGame] = useState(null);

  return (
    <main className="app">
      <header className="app-header">
        <h1>ARCADE HUB</h1>
        <p>Your destination for classic games.</p>
      </header>

      <section className="games-section">
        <h2>Choose Your Game</h2>

        <div className="games-grid">
          {games.map((game) => (
            <article className="game-card" key={game.id}>
              <div className="game-icon">{game.icon}</div>

              <h3>{game.name}</h3>

              <p>{game.description}</p>

              <span>{game.players}</span>

              <button
                type="button"
                onClick={() => setSelectedGame(game)}
              >
                Play Game
              </button>
            </article>
          ))}
        </div>
      </section>

      {selectedGame && (
        <div className="game-message">
          <h2>{selectedGame.name}</h2>
          <p>
            You selected {selectedGame.name}.
          </p>
          <button
            type="button"
            onClick={() => setSelectedGame(null)}
          >
            Back to Games
          </button>
        </div>
      )}
    </main>
  );
}
