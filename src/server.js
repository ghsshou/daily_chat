import { createServer as createHttpServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import express from "express";
import { Server as SocketIOServer } from "socket.io";

import { MessageStore, normalizeName } from "./chat.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, "..", "public");

/**
 * Build the HTTP + Socket.IO server. Returned without listening so tests can
 * bind to an ephemeral port.
 */
export function createServer() {
  const app = express();
  const store = new MessageStore();

  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", now: new Date().toISOString() });
  });

  app.get("/api/messages", (_req, res) => {
    res.json({ messages: store.list() });
  });

  const httpServer = createHttpServer(app);
  const io = new SocketIOServer(httpServer);

  const online = new Map();

  function broadcastPresence() {
    io.emit("presence", { users: [...online.values()], count: online.size });
  }

  io.on("connection", (socket) => {
    let name = "Anonymous";

    socket.emit("history", { messages: store.list() });

    socket.on("join", (payload) => {
      name = normalizeName(payload?.user);
      online.set(socket.id, name);
      const notice = store.add({ user: "system", text: `${name} joined the chat` });
      io.emit("message", notice);
      broadcastPresence();
    });

    socket.on("message", (payload) => {
      try {
        const message = store.add({ user: name, text: payload?.text });
        io.emit("message", message);
      } catch {
        socket.emit("error_message", { error: "Message text is required." });
      }
    });

    socket.on("disconnect", () => {
      if (online.has(socket.id)) {
        online.delete(socket.id);
        const notice = store.add({ user: "system", text: `${name} left the chat` });
        io.emit("message", notice);
        broadcastPresence();
      }
    });
  });

  return { httpServer, io, app, store };
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || "0.0.0.0";
  const { httpServer } = createServer();
  httpServer.listen(port, host, () => {
    console.log(`daily_chat listening on http://${host}:${port}`);
  });
}
