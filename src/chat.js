import { randomUUID } from "node:crypto";

const MAX_NAME_LENGTH = 40;
const MAX_TEXT_LENGTH = 2000;

function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/**
 * In-memory message store for the current day. Messages older than the current
 * calendar day (UTC) are pruned automatically, giving the app its "daily" reset
 * behavior without any external database.
 */
export class MessageStore {
  constructor() {
    this._messages = [];
  }

  _prune(now = new Date()) {
    const today = dayKey(now);
    this._messages = this._messages.filter((m) => dayKey(new Date(m.timestamp)) === today);
  }

  list(now = new Date()) {
    this._prune(now);
    return this._messages.slice();
  }

  add({ user, text }, now = new Date()) {
    const cleanUser = normalizeName(user);
    const cleanText = typeof text === "string" ? text.trim() : "";
    if (!cleanText) {
      throw new Error("Message text is required.");
    }
    this._prune(now);
    const message = {
      id: randomUUID(),
      user: cleanUser,
      text: cleanText.slice(0, MAX_TEXT_LENGTH),
      timestamp: now.toISOString(),
    };
    this._messages.push(message);
    return message;
  }
}

export function normalizeName(name) {
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed) {
    return "Anonymous";
  }
  return trimmed.slice(0, MAX_NAME_LENGTH);
}
