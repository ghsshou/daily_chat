import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

import { io as ioClient } from "socket.io-client";

import { createServer } from "../src/server.js";
import { MessageStore } from "../src/chat.js";

test("MessageStore prunes messages from previous days", () => {
  const store = new MessageStore();
  const today = new Date("2024-05-02T10:00:00.000Z");
  store.add({ user: "a", text: "yesterday" }, new Date("2024-05-01T10:00:00.000Z"));
  store.add({ user: "b", text: "today" }, today);
  const list = store.list(today);
  assert.equal(list.length, 1);
  assert.equal(list[0].text, "today");
});

test("MessageStore rejects empty messages", () => {
  const store = new MessageStore();
  assert.throws(() => store.add({ user: "a", text: "   " }));
});

async function startServer() {
  const { httpServer } = createServer();
  await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const { port } = httpServer.address();
  return { httpServer, url: `http://127.0.0.1:${port}` };
}

test("end-to-end: a message from one client is broadcast to another and stored", async () => {
  const { httpServer, url } = await startServer();

  const alice = ioClient(url, { transports: ["websocket"] });
  const bob = ioClient(url, { transports: ["websocket"] });

  try {
    await Promise.all([once(alice, "connect"), once(bob, "connect")]);

    alice.emit("join", { user: "Alice" });
    bob.emit("join", { user: "Bob" });

    // Bob listens for a real (non-system) chat message from Alice.
    const received = new Promise((resolve) => {
      bob.on("message", (msg) => {
        if (msg.user === "Alice" && msg.text === "hello world") {
          resolve(msg);
        }
      });
    });

    alice.emit("message", { text: "hello world" });

    const msg = await received;
    assert.equal(msg.user, "Alice");
    assert.equal(msg.text, "hello world");

    const res = await fetch(`${url}/api/messages`);
    const body = await res.json();
    const texts = body.messages.map((m) => m.text);
    assert.ok(texts.includes("hello world"), "REST history should include the message");
  } finally {
    alice.close();
    bob.close();
    await new Promise((resolve) => httpServer.close(resolve));
  }
});

test("health endpoint responds ok", async () => {
  const { httpServer, url } = await startServer();
  try {
    const res = await fetch(`${url}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
  } finally {
    await new Promise((resolve) => httpServer.close(resolve));
  }
});
