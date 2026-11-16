const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { randomUUID } = require("node:crypto");
const cors = require("cors");
const app = express();
app.use(
  cors({
    origin: "http://127.0.0.1:5500",
  }),
);
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://127.0.0.1:5500",
  },
});

io.on("connection", (socket) => {
  console.log("有使用者連線成功");

  socket.on("test:hello", ({ roomId, text }, ack) => {
    console.log(roomId);
    console.log(text);
    ack({
      success: true,
      message: "ACK正常回覆",
    });
  });
});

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
  res.status(201).json(room);
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/rooms/:roomId", (req, res) => {
  const roomId = req.params.roomId;
  const targetRoom = rooms.get(roomId);

  if (!targetRoom) {
    return res.status(404).json({
      message: "找不到聊天室",
    });
  } else if (Date.now() >= targetRoom.expiresAt) {
    return res.status(404).json({
      message: "聊天室已過期",
    });
  } else if (targetRoom.state === "closed") {
    return res.status(404).json({
      message: "聊天室已關閉",
    });
  } else {
    return res.status(200).json(targetRoom);
  }
});

server.listen(PORT, () => {
  console.log(`伺服器已啟動：http://localhost:${PORT}`);
});
