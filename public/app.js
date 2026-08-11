const socket = io();

const messagesEl = document.getElementById("messages");
const composer = document.getElementById("composer");
const nameInput = document.getElementById("name-input");
const messageInput = document.getElementById("message-input");
const presenceCount = document.getElementById("presence-count");
const statusDot = document.getElementById("status-dot");

const STORAGE_KEY = "daily_chat_name";
nameInput.value = localStorage.getItem(STORAGE_KEY) || "";

let myName = nameInput.value.trim() || "Anonymous";

function join() {
  myName = nameInput.value.trim() || "Anonymous";
  localStorage.setItem(STORAGE_KEY, nameInput.value.trim());
  socket.emit("join", { user: myName });
}

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderMessage(msg) {
  const li = document.createElement("li");

  if (msg.user === "system") {
    li.className = "message system";
    li.textContent = msg.text;
    messagesEl.appendChild(li);
    scrollToBottom();
    return;
  }

  li.className = "message" + (msg.user === myName ? " own" : "");

  const meta = document.createElement("div");
  meta.className = "meta";

  const author = document.createElement("span");
  author.className = "author";
  author.textContent = msg.user;

  const time = document.createElement("span");
  time.className = "time";
  time.textContent = formatTime(msg.timestamp);

  meta.appendChild(author);
  meta.appendChild(time);

  const body = document.createElement("div");
  body.className = "body";
  body.textContent = msg.text;

  li.appendChild(meta);
  li.appendChild(body);
  messagesEl.appendChild(li);
  scrollToBottom();
}

function scrollToBottom() {
  const chat = document.getElementById("chat");
  chat.scrollTop = chat.scrollHeight;
}

socket.on("connect", () => {
  statusDot.classList.add("online");
  join();
});

socket.on("disconnect", () => {
  statusDot.classList.remove("online");
});

socket.on("history", ({ messages }) => {
  messagesEl.innerHTML = "";
  messages.forEach(renderMessage);
});

socket.on("message", renderMessage);

socket.on("presence", ({ count }) => {
  presenceCount.textContent = `${count} online`;
});

nameInput.addEventListener("change", join);

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit("message", { text });
  messageInput.value = "";
  messageInput.focus();
});
