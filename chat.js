const socket = io("http://localhost:3000");
let isRoomJoined = false;
socket.on("connect", () => {
  isRoomJoined = false;
  console.log("前端 Socket.IO 連線成功");
  const params = new URLSearchParams(window.location.search);
  const roomId = params.get("roomId");

  if (!roomId) {
    console.log("網址缺少聊天室 ID");
    return;
  }

  socket.emit("room:join", { roomId }, (response) => {
    console.log("加入聊天室的 ACK：", response);
    if (!response.success) {
      console.log("加入失敗", response.message);
      console.log("加入失敗時的狀態：", isRoomJoined);

      return;
    }
    isRoomJoined = true;
    console.log("目前加入聊天室狀態：", isRoomJoined);
    console.log("加入成功", response.message);
  });

  socket.emit("message:send", {
    roomId,
    text: "Hello",
  });

  socket.timeout(5000).emit(
    "test:hello",
    {
      roomId: "abc123",
      text: "大家好",
    },
    (err, response) => {
      if (err) {
        console.log("等待伺服器回覆逾時");
        return;
      }
      if (response.success) {
        console.log(response.message);
      } else {
        console.log(response.message);
      }
    },
  );
});

function handleReply(message) {
  console.log(message);
}

socket.on("test:reply", handleReply);

socket.off("test:reply", handleReply);

socket.on("test:reply", handleReply);

socket.on("disconnect", () => {
  isRoomJoined = false;
  console.log("斷線後加入聊天室狀態：", isRoomJoined);
  console.log("與伺服器斷開連線");
});
socket.on("message:receive", (data) => {
  console.log("收到聊天室訊息：", data);
});

const tutorialTitle = document.querySelector("#tutorial-title");
const tutorialDescription = document.querySelector("#tutorial-description");
const tutorialProgress = document.querySelector("#tutorial-progress");
const tutorialNext = document.querySelector("#tutorial-next");
const overlay = document.querySelector(".overlay");
const tooltip = document.querySelector(".tooltip");
const statusBar = document.querySelector(".chat-info");
const messageForm = document.querySelector(".message-form");
const selfMessage = document.querySelector(".message.self");
const closeButton = document.querySelector(".close-btn");

const form = document.querySelector(".message-form");
const message = document.querySelector("#message");
const messages = document.querySelector(".messages");
const params = new URLSearchParams(window.location.search);
const roomId = params.get("roomId");

const chatMessages = [];
const chatContainer = document.querySelector("#chat-container");
const errorContainer = document.querySelector("#error-container");
const errorMessage = document.querySelector("#error-message");

const tutorials = [
  {
    title: "聊天室狀態",
    description: "查看目前在線人數與剩餘時間。 聊天室最多保留 60 分鐘",
  },
  {
    title: "傳送訊息",
    description: "在下方輸入訊息，點擊傳用按鈕",
  },
  {
    title: "收回訊息",
    description: "長按自己發送的訊息，可以選擇收回",
  },
  {
    title: "關閉聊天室",
    description: "任何成員都可以選擇提前關閉聊天室",
  },
];

let tutorialIndex = 0;

const tutorialTargets = [statusBar, messageForm, selfMessage, closeButton];

function highlightTutorial() {
  tutorialTargets.forEach((target) => {
    target.classList.remove("tutorial-active");
  });
  tutorialTargets[tutorialIndex].classList.add("tutorial-active");
}

function positionTutorial() {
  const currentTarget = tutorialTargets[tutorialIndex];
  const rect = currentTarget.getBoundingClientRect();
  if (tutorialIndex === 1) {
    tooltip.style.top = `${rect.top - tooltip.offsetHeight - 12}px`;
  } else if (tutorialIndex === 3) {
    tooltip.style.top = `${rect.bottom + 40}px`;
  } else {
    tooltip.style.top = `${rect.bottom + 12}px`;
  }
}

function showTutorial() {
  const currentTutorial = tutorials[tutorialIndex];
  tutorialTitle.textContent = currentTutorial.title;
  tutorialDescription.textContent = currentTutorial.description;
  tutorialProgress.textContent = `${tutorialIndex + 1} / ${tutorials.length}`;

  if (tutorialIndex === tutorials.length - 1) {
    tutorialNext.textContent = "開始聊天";
  } else {
    tutorialNext.textContent = "下一步";
  }
  highlightTutorial();
  positionTutorial();
}
showTutorial();

function nextTutorial() {
  if (tutorialIndex < tutorials.length - 1) {
    tutorialIndex++;
    showTutorial();
  } else {
    overlay.hidden = true;
    tooltip.hidden = true;

    tutorialTargets.forEach((target) => {
      target.classList.remove("tutorial-active");
    });
  }
}
tutorialNext.addEventListener("click", nextTutorial);

document.addEventListener("click", (event) => {
  if (overlay.hidden) return;
  if (event.target.closest("#tutorial-next")) return;
  nextTutorial();
});

async function checkRoom() {
  try {
    const response = await fetch(`http://localhost:3000/rooms/${roomId}`);
    const data = await response.json();
    if (!response.ok) {
      errorMessage.textContent = data.message;
      chatContainer.hidden = true;
      errorContainer.hidden = false;
      return;
    }
    console.log("聊天室驗證成功:", data);
    chatContainer.hidden = false;
    errorContainer.hidden = true;

    showTutorial();
  } catch (error) {
    console.error("查詢聊天室失敗", error);

    errorMessage.textContent = "無法連線至伺服器，請稍後再試";
    errorContainer.hidden = false;
  }
}
if (roomId) {
  checkRoom();
} else {
  errorMessage.textContent = "網址缺少聊天室 ID";
  errorContainer.hidden = false;
}

function renderMessage(data) {
  const newMessage = document.createElement("article");
  const messageBody = document.createElement("div");
  const time = document.createElement("span");
  const sender = document.createElement("p");
  const messageText = document.createElement("p");
  messageBody.append(time, messageText);
  newMessage.append(sender, messageBody);

  sender.textContent = data.sender;
  time.textContent = data.time;
  messageText.textContent = data.text;
  newMessage.classList.add("message");
  if (data.isSelf === true) {
    newMessage.classList.add("self");
  } else {
    newMessage.classList.add("other");
  }

  sender.classList.add("sender");
  messageText.classList.add("message-text");
  messageBody.classList.add("message-body");
  time.classList.add("time");
  messages.append(newMessage);
  messages.scrollTop = messages.scrollHeight;
}
if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = message.value.trim();
    if (text === "") {
      return;
    }

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");

    const newData = {
      sender: "我",
      text: text,
      isSelf: true,
      time: `${hours}:${minutes}`,
    };
    chatMessages.push(newData);
    renderMessage(newData);
    message.value = "";
  });
}
