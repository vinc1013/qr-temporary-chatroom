const express = require("express");
const { randomUUID } = require("node:crypto");
const app = express();
const rooms = new Map();

const PORT = 3000;

app.post("/rooms", (req, res) => {
  const roomId = randomUUID();
  const now = Date.now();
  const expiresAt = now + 60 * 60 * 1000;

  const room = {
    roomId: roomId,
    createdAt: now,
    expiresAt: expiresAt,
    state: "active",
  };
  rooms.set(room.roomId, room);
  console.log("目前聊天室數量", rooms.size);

  res.status(201).json(room);
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`伺服器已啟動：http://localhost:${PORT}`);
});
