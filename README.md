# daily_chat

A small real-time chat web application. Every UTC day starts a fresh conversation — messages from previous days are pruned automatically, so there is no database to manage.

Built with [Express](https://expressjs.com/) and [Socket.IO](https://socket.io/).

## Features

- Real-time messaging over WebSockets (Socket.IO)
- Live presence count (how many people are online)
- Join/leave system notices
- Daily message reset (in-memory, UTC-day scoped)
- Modern, responsive single-page UI

## Requirements

- Node.js >= 20
- npm

## Getting started

```bash
npm ci        # install dependencies
npm start     # start the server on http://localhost:3000
```

Then open http://localhost:3000 in your browser. Open it in two tabs (or two
browsers) to see messages broadcast in real time.

Set a different port with the `PORT` environment variable:

```bash
PORT=4000 npm start
```

## Development

```bash
npm run dev   # start with auto-reload (node --watch)
npm test      # run the automated test suite (node --test)
```

## HTTP endpoints

| Method | Path            | Description                              |
| ------ | --------------- | ---------------------------------------- |
| GET    | `/`             | Chat UI                                  |
| GET    | `/api/health`   | Health check (`{ "status": "ok", ... }`) |
| GET    | `/api/messages` | Today's message history as JSON          |

## Socket.IO events

| Event        | Direction        | Payload                          |
| ------------ | ---------------- | -------------------------------- |
| `join`       | client → server  | `{ user }`                       |
| `message`    | client → server  | `{ text }`                       |
| `history`    | server → client  | `{ messages }`                   |
| `message`    | server → clients | a single message object          |
| `presence`   | server → clients | `{ users, count }`               |

## Project layout

```
src/
  chat.js      # in-memory daily message store (pure, unit-tested)
  server.js    # Express + Socket.IO wiring
public/
  index.html   # chat UI
  styles.css
  app.js        # client-side Socket.IO logic
test/
  chat.test.js # unit + end-to-end tests
```
