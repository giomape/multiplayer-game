const WebSocket = require('ws');
const config = require('../shared/config.js');

const wss = new WebSocket.Server({ port: 3000 });

const players = {};
const snakes = {
  1: [],
  2: []
};
const scores = { 1: 0, 2: 0 };
const gameActive = { 1: true, 2: true };
const nextDirection = { 1: 'right', 2: 'left' };
const currentDirection = { 1: 'right', 2: 'left' };
let food = null;
let gameLoopInterval = null;

function initializeSnake(playerNum) {
  const pos = config.INITIAL_POSITIONS[playerNum === 1 ? 'player1' : 'player2'];
  snakes[playerNum] = [];
  for (let i = 0; i < config.INITIAL_SNAKE_LENGTH; i++) {
    snakes[playerNum].push({
      x: pos.x - (pos.direction === 'right' ? i : -i),
      y: pos.y
    });
  }
  currentDirection[playerNum] = pos.direction;
  nextDirection[playerNum] = pos.direction;
}

function spawnFood() {
  let newFood;
  let isValid = false;
  while (!isValid) {
    newFood = {
      x: Math.floor(Math.random() * config.GRID_WIDTH),
      y: Math.floor(Math.random() * config.GRID_HEIGHT)
    };
    isValid = !snakes[1].some(s => s.x === newFood.x && s.y === newFood.y) &&
              !snakes[2].some(s => s.x === newFood.x && s.y === newFood.y);
  }
  food = newFood;
}

function resetGame() {
  initializeSnake(1);
  initializeSnake(2);
  scores[1] = 0;
  scores[2] = 0;
  gameActive[1] = true;
  gameActive[2] = true;
  spawnFood();
  console.log('Game reset');
}

function moveSnake(playerNum) {
  if (!gameActive[playerNum]) return;

  const snake = snakes[playerNum];
  const head = snake[0];
  const direction = nextDirection[playerNum];
  currentDirection[playerNum] = direction;

  let newHead;
  switch (direction) {
    case 'up':
      newHead = { x: head.x, y: head.y - 1 };
      break;
    case 'down':
      newHead = { x: head.x, y: head.y + 1 };
      break;
    case 'left':
      newHead = { x: head.x - 1, y: head.y };
      break;
    case 'right':
      newHead = { x: head.x + 1, y: head.y };
      break;
  }

  // Check wall collision
  if (newHead.x < 0 || newHead.x >= config.GRID_WIDTH ||
      newHead.y < 0 || newHead.y >= config.GRID_HEIGHT) {
    gameActive[playerNum] = false;
    console.log(`Player ${playerNum} hit wall`);
    return;
  }

  // Check self collision
  if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
    gameActive[playerNum] = false;
    console.log(`Player ${playerNum} hit self`);
    return;
  }

  snake.unshift(newHead);

  // Check food collision
  if (newHead.x === food.x && newHead.y === food.y) {
    scores[playerNum]++;
    console.log(`Player ${playerNum} ate food! Score: ${scores[playerNum]}`);
    spawnFood();
  } else {
    snake.pop();
  }
}

function gameLoop() {
  moveSnake(1);
  moveSnake(2);
  broadcastGameState();
}

function broadcastGameState() {
  const state = {
    snakes: {
      1: snakes[1],
      2: snakes[2]
    },
    food: food,
    scores: scores,
    gameActive: gameActive,
    playerCount: Object.keys(players).length
  };

  const message = JSON.stringify(state);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

wss.on('connection', (ws) => {
  console.log(`Client connected. Total clients: ${wss.clients.size}`);

  // Assign player number
  let playerNum = null;
  if (!players[1]) {
    playerNum = 1;
    players[1] = { id: ws, connected: true };
    console.log('Player 1 joined');
  } else if (!players[2]) {
    playerNum = 2;
    players[2] = { id: ws, connected: true };
    console.log('Player 2 joined');
  } else {
    console.log('Game full, rejecting connection');
    ws.send(JSON.stringify({ error: 'Game is full' }));
    ws.close();
    return;
  }

  // Initialize game if both players connected
  if (Object.keys(players).length === 2 && !gameLoopInterval) {
    resetGame();
    gameLoopInterval = setInterval(gameLoop, config.TICK_RATE);
    console.log('Game started');
  }

  ws.send(JSON.stringify({ playerNum: playerNum, config: config }));

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      if (message.type === 'input' && playerNum) {
        const direction = message.direction;
        if (['up', 'down', 'left', 'right'].includes(direction)) {
          // Prevent reverse direction
          const current = currentDirection[playerNum];
          if ((current === 'up' && direction === 'down') ||
              (current === 'down' && direction === 'up') ||
              (current === 'left' && direction === 'right') ||
              (current === 'right' && direction === 'left')) {
            return;
          }
          nextDirection[playerNum] = direction;
        }
      }
    } catch (e) {
      console.error('Invalid message:', e);
    }
  });

  ws.on('close', () => {
    if (playerNum) {
      players[playerNum] = null;
      console.log(`Player ${playerNum} disconnected`);

      // Stop game if a player disconnects
      if (gameLoopInterval) {
        clearInterval(gameLoopInterval);
        gameLoopInterval = null;
        console.log('Game paused');
      }

      // Allow reconnection
      if (!players[1] && !players[2]) {
        resetGame();
      }
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

console.log('Snake game server listening on ws://localhost:3000');
