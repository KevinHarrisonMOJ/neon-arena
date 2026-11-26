# Neon Arena: online multiplayer battle

A playable top-down shooter with real-time server-authoritative movement, aiming, projectiles, damage, respawning, obstacles, and leaderboard. Supports **up to 32 simultaneous players** on one server.

## Run locally

1. Install Node.js 20+.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000` in a browser.

## Play online with friends

Deploy this project to a Node.js hosting provider that supports **persistent WebSocket connections** (for example, Render or Railway). Set the start command to `npm start`, and share the public HTTPS URL with friends. Everyone must open the **same URL**. One server process hosts one shared arena for up to 32 players. This download is source code, not an already-hosted public game.

## Controls

WASD / arrow keys: move. Mouse: aim. Hold mouse button or Space: shoot. On touch devices use the direction and FIRE buttons (aim defaults right on touch). Four hits eliminate an opponent, then they respawn. Highest eliminations leads the scoreboard.

## Notes

The game is a prototype: no accounts, anti-cheat protections, persistence, moderation, or matchmaking. For public use, add rate limits, security review, and moderation. Run a single server instance unless you implement shared room/state coordination.
