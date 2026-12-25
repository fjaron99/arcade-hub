# Arcade Hub

Play classic board games in your browser, with no signup. Choose a computer opponent or pass the device to a friend.

**[Open Arcade Hub](https://fjaron99.github.io/arcade-hub/)** · **[Play on itch.io](https://fjaron99.itch.io/arcade-hub)**

| Game | Play |
| --- | --- |
| Chess | [Play chess](https://fjaron99.github.io/arcade-hub/games/chess/) |
| Checkers | [Play checkers](https://fjaron99.github.io/arcade-hub/games/checkers/) |
| Connect Four | [Play Connect Four](https://fjaron99.github.io/arcade-hub/games/connect/) |
| Tic Tac Toe | [Play Tic Tac Toe](https://fjaron99.github.io/arcade-hub/games/tic/) |

The computer opponents use local game logic. Two-player mode works on one device. Online matchmaking is not available.

## Run locally

Use a current Node.js LTS release. No package installation is required.

```sh
npm test
npm run build
npm run dev
```

Open the loopback address printed by the development server. The build creates a static site in `dist/`. Run `npm run pages` after editing the home page or game page descriptions to regenerate the checked-in game pages and sitemap.

## Publishing

The repository's root is the GitHub Pages showcase. The `dist/` directory can also be copied to a static host. Keep the `games/` directory and JavaScript files together. The sitemap and canonical URLs currently point to the GitHub Pages showcase and must be updated for a different domain.

Advertising is disabled. Read [ADVERTISING.md](ADVERTISING.md) before enabling it and [LAUNCH.md](LAUNCH.md) for sharing and launch guidance.
