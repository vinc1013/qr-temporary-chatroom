const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const { send } = require("node:process");
const test = require("node:test");
const { create } = require("node:domain");
const app = express();
app.use(express.static(path.join(__dirname, "..", "public")));
const server = http.createServer(app);
const io = new Server(server);

io.on("connection", (socket) => {
  let joinedRoomId = null;

  socket.on("room:join", (data, ack) => {
    const roomId = data?.roomId;
    const requestedGuestId = data?.guestId;
    const requestedResumeToken = data?.resumeToken;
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

    const messages = roomMessages.get(roomId);
    if (!Array.isArray(messages)) {
      if (typeof ack === "function") {
        ack({
          success: false,
          message: "無法取得歷史紀錄",
        });
      }
      return;
    }

    const guest = getOrCreateGuest(
      roomId,
      requestedGuestId,
      requestedResumeToken,
    );
    if (!guest) {
      if (typeof ack === "function") {
        ack({
          success: false,
          message: "無法建立訪客身份",
        });
      }
      return;
    }

    socket.join(roomId);
    joinedRoomId = roomId;
    socket.data.guestId = guest.guestId;
    socket.data.guestNumber = guest.guestNumber;

    io.to(roomId).emit("room:count", {
      count: io.sockets.adapter.rooms.get(roomId)?.size ?? 0,
    });

    if (typeof ack === "function") {
      ack({
        success: true,
        message: "成功加入聊天室",
        guestId: guest.guestId,
        resumeToken: guest.resumeToken,
        guestNumber: guest.guestNumber,
        messages: messages,
      });
    }
  });

  socket.on("message:send", (data, callback) => {
    const roomId = data?.roomId;
    const result = validateRoom(roomId);
    if (!result.success) {
      if (typeof callback === "function") {
        callback({ success: false, message: result.message });
      }
      return;
    }
    const joinedRooms = socket.rooms;
    const isMember = joinedRooms.has(roomId);
    if (!isMember) {
      if (typeof callback === "function") {
        callback({ success: false, message: "尚未加入聊天室" });
      }
      return;
    }
    if (joinedRoomId !== roomId || !socket.data.guestId) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "無效的訪客會員",
        });
      }
      return;
    }
    const text = data.text;
    if (typeof text !== "string") {
      if (typeof callback === "function") {
        callback({ success: false, message: "訊息必須是字串" });
      }
      return;
    }
    if (text.trim() === "") {
      if (typeof callback === "function") {
        callback({ success: false, message: "訊息不能為空" });
      }
      return;
    }
    if (text.length > 500) {
      if (typeof callback === "function") {
        callback({ success: false, message: "訊息長度超過限制" });
      }
      return;
    }
    const message = {
      messageId: randomUUID(),
      roomId: roomId,
      text: data.text,
      senderId: socket.data.guestId,
      senderNumber: socket.data.guestNumber,
      createdAt: Date.now(),
    };
    const messages = roomMessages.get(roomId);
    if (!Array.isArray(messages)) {
      console.error("找不到訊息紀錄");
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "找不到訊息紀錄",
        });
      }
      return;
    }
    messages.push(message);

    io.to(roomId).emit("message:receive", message);
    if (typeof callback === "function") {
      callback({ success: true });
    }
  });
  socket.on("message:recall", (data, callback) => {
    const roomId = data?.roomId;
    const messageId = data?.messageId;
    const result = validateRoom(roomId);

    if (!result.success) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: result.message,
        });
      }
      return;
    }
    if (joinedRoomId !== roomId) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "尚未加入指定聊天室",
        });
      }
      return;
    }
    if (!socket.data.guestId) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "無法取得訪客身份",
        });
      }
      return;
    }
    const messages = roomMessages.get(roomId);
    if (!Array.isArray(messages)) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "無法取得歷史訊息",
        });
      }
      return;
    }
    const targetMessage = messages.find((message) => {
      return message.messageId === messageId;
    });
    if (!targetMessage) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "找不到指定訊息",
        });
      }
      return;
    }
    if (targetMessage.senderId !== socket.data.guestId) {
      if (typeof callback === "function") {
        callback({
          success: false,
          message: "只能收回自己的訊息",
        });
      }
      return;
    }
    //使用 filter() 建立新的歷史訊息陣列，再透過 Map.set() 更新指定聊天室的資料。
    const updatedMessages = messages.filter((message) => {
      return message.messageId !== messageId;
    });
    roomMessages.set(roomId, updatedMessages);
    //廣播訊息收回事件
    io.to(roomId).emit("message:recalled", {
      roomId,
      messageId,
    });
    if (typeof callback === "function") {
      callback({
        success: true,
      });
    }
  });

  socket.on("room:close", (data, ack) => {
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
    roomGuests.delete(roomId);
    roomMessages.delete(roomId);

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
    if (joinedRoomId) {
      io.to(joinedRoomId).emit("room:count", {
        count: io.sockets.adapter.rooms.get(joinedRoomId)?.size ?? 0,
      });
    }
  });
  socket.on("disconnecting", () => {});
});

const rooms = new Map();
const roomGuests = new Map();
const roomMessages = new Map();

const PORT = process.env.PORT || 3000;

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

  if (room.state === "expired" || Date.now() >= room.expiresAt) {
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

function getOrCreateGuest(roomId, requestedGuestId, requestedResumeToken) {
  const guests = roomGuests.get(roomId);

  if (!guests) {
    return null;
  }

  const existingGuest = guests.get(requestedGuestId);

  if (existingGuest && existingGuest.resumeToken === requestedResumeToken) {
    return existingGuest;
  }

  const guestId = randomUUID();
  const guestNumber = guests.size + 1;

  const guest = {
    guestId: guestId,
    resumeToken: randomUUID(),
    guestNumber: guestNumber,
  };

  guests.set(guestId, guest);

  return guest;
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
  roomGuests.delete(roomId);
  roomMessages.delete(roomId);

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
  roomMessages.set(roomId, []);
  roomGuests.set(roomId, new Map());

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
