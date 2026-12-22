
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
  if (fields.length !== 6) {
    throw new Error("Invalid FEN: expected six fields.");
  }

  const [placement, activeColor, castlingRights, enPassant, halfmoveText, fullmoveText] = fields;
  const rows = placement.split("/");
  const board = Array(128).fill(".");
  const halfmove = Number(halfmoveText);
  const fullmove = Number(fullmoveText);
  const validCounters =
    /^\d+$/.test(halfmoveText) &&
    /^\d+$/.test(fullmoveText) &&
    Number.isSafeInteger(halfmove) &&
    Number.isSafeInteger(fullmove) &&
    fullmove >= 1;

  const validEnPassant =
    enPassant === "-" ||
    (/^[a-h][36]$/.test(enPassant) &&
      ((activeColor === "b" && enPassant[1] === "3") ||
       (activeColor === "w" && enPassant[1] === "6")));

  if (
    rows.length !== 8 ||
    !/^[wb]$/.test(activeColor) ||
    !/^(?:-|K?Q?k?q?)$/.test(castlingRights) ||
    !validEnPassant ||
    !validCounters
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
