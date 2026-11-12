const now = Date.now();
const expiresAt = now + 60 * 60 * 1000;

const room = {
  roomId: "room001",
  createdAt: now,
  expiresAt: expiresAt,
  state: "closed",
};

const rooms = new Map();
rooms.set("room001", room);

const targetRoom = rooms.get("room001");
if (!targetRoom) {
  console.log("找不到聊天室");
} else if (Date.now() >= targetRoom.expiresAt) {
  console.log("聊天室已過期");
} else if (targetRoom.state === "closed") {
  console.log("聊天室已關閉");
} else {
  console.log("聊天室仍然有效");
}

// console.log(rooms.get("room001"));
// console.log(rooms.get("room999"));
