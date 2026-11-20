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

    const roomId = data?.roomId;
    const result = validateRoom(roomId);

    if (!result.success) {
      console.log("加入聊天室失敗：", result.message);

      if (typeof ack === "function") {
        ack({
          success: false,
          message: result.message,
        });
      }
      return;
    }

    socket.join(roomId);
    joinedRoomId = roomId;

    io.to(roomId).emit("room:count", {
      count: io.sockets.adapter.rooms.get(roomId)?.size ?? 0,
    });

    if (typeof ack === "function") {
      ack({
        success: true,
        message: "成功加入聊天室",
      });
    }
  });

  socket.on("message:send", (data, callback) => {
    console.log("收到訊息傳送請求：", data);

    const roomId = data?.roomId;
    const result = validateRoom(roomId);
    if (!result.success) {
      console.log("訊息傳送失敗：", result.message);

      if (typeof callback === "function") {
        callback({ success: false, message: result.message });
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

  socket.on("room:close", (data, ack) => {
    console.log("收到關閉聊天室請求：", data);

    const roomId = data?.roomId;

    const result = validateRoom(roomId);

    if (!result.success) {
      if (typeof ack === "function") {
        ack({
          success: false,
          message: result.message,
        });
      }
      return;
    }

    if (!socket.rooms.has(roomId)) {
      if (typeof ack === "function") {
        ack({
          success: false,
          message: "尚未加入聊天室，無法關閉",
        });
      }
      return;
    }

    const room = result.room;
    room.state = "closed";

    console.log("聊天室已手動關閉：", roomId);

    io.to(roomId).emit("room:closed", {
      roomId,
      message: "聊天室已關閉",
    });

    if (typeof ack === "function") {
      ack({
        success: true,
        message: "聊天室已成功關閉",
      });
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

function validateRoom(roomId) {
  const room = rooms.get(roomId);

  if (!room) {
    return {
      success: false,
      message: "聊天室不存在",
    };
  }

  if (room.state === "closed") {
    return {
      success: false,
      message: "聊天室已關閉",
    };
  }

  if (rooms.state === "expired" || Date.now() >= room.expiresAt) {
    return {
      success: false,
      message: "聊天室已過期",
    };
  }

  return {
    success: true,
    room,
  };
}

function expireRoom(roomId) {
  const room = rooms.get(roomId);

  if (!room) {
    return;
  }

  if (room.state !== "active") {
    return;
  }

  if (Date.now() < room.expiresAt) {
    return;
  }

  room.state = "expired";

  console.log("聊天室已到期：", roomId);
  io.to(roomId).emit("room:expired", {
    roomId,
    message: "聊天室已過期",
  });
}

function scheduleRoomExpiration(roomId) {
  const room = rooms.get(roomId);

  if (!room) {
    return;
  }

  const delay = Math.max(0, room.expiresAt - Date.now());

  setTimeout(() => {
    if (Date.now() < room.expiresAt) {
      scheduleRoomExpiration(roomId);
      return;
    }
    expireRoom(roomId);
  }, delay);
}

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

  scheduleRoomExpiration(roomId);

  res.status(201).json(room);
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/rooms/:roomId", (req, res) => {
  res.set("Cache-Control", "no-store");

  const roomId = req.params.roomId;
  const result = validateRoom(roomId);

  if (!result.success) {
    return res.status(404).json({
      message: result.message,
    });
  }
  return res.status(200).json(result.room);
});

server.listen(PORT, () => {
  console.log(`伺服器已啟動：http://localhost:${PORT}`);
});
