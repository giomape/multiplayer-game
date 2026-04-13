# Multiplayer Snake Game

A minimal 2-player real-time multiplayer Snake game built with Node.js WebSocket server and vanilla JavaScript client. Demonstrates low-latency WebSocket architecture suitable for real-time games.

## Features

- **Real-time multiplayer gameplay** — Two players connect via WebSocket and play simultaneously
- **Authoritative server architecture** — Game state is maintained server-side, preventing cheating
- **Low latency** — 100ms tick rate with optimized message broadcasting
- **Auto-reconnect** — Clients automatically attempt to reconnect on disconnection
- **No external dependencies** — Vanilla HTML/CSS/JS on client, just the `ws` library on server

## Stack

- **Server**: Node.js + ws (WebSocket library)
- **Client**: Vanilla HTML5, CSS3, Canvas API
- **Shared**: Game configuration constants

## Installation

```bash
npm install
```

## Running the Game

Start the server:

```bash
npm start
```

The server will listen on `ws://localhost:3000`.

Then open the game client:

1. Open `client/index.html` in your first browser tab/window
2. Open `client/index.html` in a second browser tab/window

Both players should connect automatically. The game will start once both players are connected.

## How to Play

### Player 1 Controls
- **W** — Move Up
- **A** — Move Left
- **S** — Move Down
- **D** — Move Right

### Player 2 Controls
- **↑** — Move Up
- **←** — Move Left
- **↓** — Move Down
- **→** — Move Right

## Game Rules

- Grid size: 20×20 cells
- Each snake starts with 3 segments
- Eating food increases your snake's length and score
- Colliding with walls or yourself ends your game
- The game pauses when a player disconnects and resumes when they reconnect
- Each game tick is 100ms (10 FPS optimal gameplay)

## Architecture

### Server (`/server/index.js`)

The server maintains a single authoritative game state:

- Manages both player snakes, food position, and scores
- Runs a game loop at 100ms intervals
- Processes input from clients (direction changes)
- Broadcasts full game state to all connected clients every tick
- Detects collisions (walls, self, food)
- Handles player disconnections gracefully

### Shared (`/shared/config.js`)

Game configuration constants:

- Grid dimensions (20×20)
- Tick rate (100ms)
- Initial snake positions and directions
- Initial snake length

### Client (`/client/index.html`)

Single-file HTML/CSS/JS application:

- Connects to WebSocket server
- Renders game state on a 400×400px canvas
- Handles keyboard input and sends to server
- Displays connection status, player info, and scores
- Automatically attempts to reconnect if connection drops

## Technical Details

### Message Protocol

**Client → Server:**
```json
{
  "type": "input",
  "direction": "up|down|left|right"
}
```

**Server → Client:**
```json
{
  "snakes": {
    "1": [{"x": 5, "y": 10}, ...],
    "2": [{"x": 15, "y": 10}, ...]
  },
  "food": {"x": 3, "y": 7},
  "scores": {"1": 2, "2": 1},
  "gameActive": {"1": true, "2": true},
  "playerCount": 2
}
```

### Performance

- **Latency target**: < 50ms on localhost
- **Tick rate**: 100ms (matches broadcast frequency)
- **Message size**: ~500 bytes per state broadcast
- **Architecture**: Authoritative server prevents cheating

## File Structure

```
.
├── server/
│   └── index.js              # WebSocket server and game loop
├── client/
│   └── index.html            # Complete client application
├── shared/
│   └── config.js             # Game configuration
├── package.json              # Dependencies and scripts
└── README.md                 # This file
```

