const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { randomUUID } = require("node:crypto");
const cors = require("cors");
const path = require("node:path");
const app = express();
app.use(express.static(path.join(__dirname, "..")));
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
  let joinedRoomId = null;

  socket.on("room:join", (data, ack) => {
    console.log("收到加入聊天室請求：", data);

    const roomId = data.roomId;
    const room = rooms.get(roomId);

    if (!room) {
      console.log("聊天室不存在");
      ack({
        success: false,
        message: "聊天室不存在",
      });
      return;
    }

    const expiresAt = room.expiresAt;
    const now = Date.now();

    if (now >= expiresAt) {
      console.log("聊天室已過期");
      ack({
        success: false,
        message: "聊天室已過期",
      });
      return;
    }
    const state = room.state;
    if (state === "closed") {
      console.log("聊天室已關閉");
      ack({
        success: false,
        message: "聊天室已關閉",
      });
      return;
    }

    socket.join(roomId);
    joinedRoomId = roomId;

    io.to(roomId).emit("room:count", {
      count: io.sockets.adapter.rooms.get(roomId)?.size ?? 0,
    });

    ack({
      success: true,
      message: "成功加入聊天室",
    });
  });

  socket.on("message:send", (data, callback) => {
    console.log("收到訊息傳送請求：", data);

    const roomId = data.roomId;
    const room = rooms.get(roomId);
    if (!room) {
      console.log("訊息傳送失敗：聊天室不存在");
      if (typeof callback === "function") {
        callback({ success: false, message: "聊天室不存在" });
      }
      return;
    }
    const expiresAt = room.expiresAt;
    const now = Date.now();
    if (now >= expiresAt) {
      console.log("訊息傳送失敗：聊天室已過期");
      if (typeof callback === "function") {
        callback({ success: false, message: "聊天室已過期" });
      }
      return;
    }
    const state = room.state;
    if (state === "closed") {
      console.log("訊息傳送失敗：聊天室已關閉");
      if (typeof callback === "function") {
        callback({ success: false, message: "聊天室已關閉" });
      }
      return;
    }
    const joinedRooms = socket.rooms;
    const isMember = joinedRooms.has(roomId);
    if (!isMember) {
      console.log("訊息傳送失敗：使用者尚未加入聊天室");
      if (typeof callback === "function") {
        callback({ success: false, message: "尚未加入聊天室" });
      }
      return;
    }
    const text = data.text;
    if (typeof text !== "string") {
      console.log("訊息傳送失敗：訊息必須是字串");
      if (typeof callback === "function") {
        callback({ success: false, message: "訊息必須是字串" });
      }
      return;
    }
    if (text.trim() === "") {
      console.log("訊息傳送失敗：訊息不能為空");
      if (typeof callback === "function") {
        callback({ success: false, message: "訊息不能為空" });
      }
      return;
    }
    if (text.length > 500) {
      console.log("訊息傳送失敗：訊息長度超過限制");
      if (typeof callback === "function") {
        callback({ success: false, message: "訊息長度超過限制" });
      }
      return;
    }
    io.to(roomId).emit("message:receive", {
      roomId,
      text,
      senderId: socket.id,
    });
    if (typeof callback === "function") {
      callback({ success: true });
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("有使用者斷線：", socket.id);
    console.log("斷線原因", reason);

    console.log("聊天室剩餘成員：", io.sockets.adapter.rooms.get(joinedRoomId));
    if (joinedRoomId) {
      io.to(joinedRoomId).emit("room:count", {
        count: io.sockets.adapter.rooms.get(joinedRoomId)?.size ?? 0,
      });
    }
  });
  socket.on("disconnecting", () => {
    console.log("斷線前所屬的 Room：", socket.rooms);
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
