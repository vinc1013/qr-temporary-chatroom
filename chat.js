const tutorialTitle = document.querySelector("#tutorial-title");
const tutorialDescription = document.querySelector("#tutorial-description");
const tutorialProgress = document.querySelector("#tutorial-progress");
const tutorialNext = document.querySelector("#tutorial-next");
const overlay = document.querySelector(".overlay");
const tooltip = document.querySelector(".tooltip");
const statusBar = document.querySelector(".chat-info");
const messageForm = document.querySelector(".message-form");
const messageInput = document.querySelector("#message");
const selfMessage = document.querySelector(".message.self");
const closeButton = document.querySelector(".close-btn");
const message = document.querySelector("#message");
const messages = document.querySelector(".messages");
const params = new URLSearchParams(window.location.search);
const roomId = params.get("roomId");
const chatContainer = document.querySelector("#chat-container");
const errorContainer = document.querySelector("#error-container");
const errorMessage = document.querySelector("#error-message");
const messageList = document.querySelector(".messages");
const onlineCount = document.querySelector("#onlineCount");
const remainingTime = document.querySelector("#remainingTime");
const socket = io();

let isRoomJoined = false;
let roomValidationStatus = "pending";
let hasShownTutorial = false;
let roomExpired = false;

function updateChatVisibility() {
  if (roomValidationStatus === "success" && isRoomJoined) {
    chatContainer.hidden = false;
    errorContainer.hidden = true;
    console.log("可以顯示聊天室");
  } else {
    chatContainer.hidden = true;
  }
}

socket.on("room:count", (data) => {
  onlineCount.textContent = `${data.count} 人在線`;
});
socket.on("connect", async () => {
  isRoomJoined = false;
  updateChatVisibility();
  console.log("前端 Socket.IO 連線成功");

  if (!roomId) {
    console.log("網址缺少聊天室 ID");
    return;
  }
  const connectionId = socket.id;
  const isValid = await checkRoom();
  if (!isValid) {
    console.log("HTTP 驗證失敗，停止加入聊天室");
    return;
  }
  if (!socket.connected || socket.id !== connectionId) {
    console.log("Socket.IO 連線已改變，取消這次加入");
    return;
  }

  socket.timeout(5000).emit("room:join", { roomId }, (err, response) => {
    if (err) {
      isRoomJoined = false;
      updateChatVisibility();
      errorMessage.textContent = "加入聊天室逾時，請重新整理後再試";
      errorContainer.hidden = false;
      console.log("加入聊天室 ACK 逾時");
      return;
    }
    console.log("加入聊天室的 ACK：", response);
    if (!response.success) {
      isRoomJoined = false;
      updateChatVisibility();
      console.log("加入失敗", response.message);
      errorMessage.textContent = response.message;
      errorContainer.hidden = false;
      return;
    }
    isRoomJoined = true;
    updateChatVisibility();
    if (!hasShownTutorial) {
      hasShownTutorial = true;
      showTutorial();
    }
    console.log("目前加入聊天室狀態：", isRoomJoined);
    console.log("加入成功", response.message);
  });
});

function handleRoomExpired() {
  roomExpired = true;
  isRoomJoined = false;
  roomValidationStatus = "error";

  if (countdownTimer !== null) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }

  if (expirationRetryTimer !== null) {
    clearTimeout(expirationRetryTimer);
    expirationRetryTimer = null;
  }

  remainingTime.textContent = "00:00";

  overlay.hidden = true;
  tooltip.hidden = true;

  tutorialTargets.forEach((target) => {
    target.classList.remove("tutorial-active");
  });

  updateChatVisibility();

  errorMessage.textContent = "聊天室已過期";
  errorContainer.hidden = false;
}

socket.on("room:expired", (data) => {
  if (data?.roomId !== roomId) {
    return;
  }

  console.log("收到聊天室到期通知：", data);

  handleRoomExpired();
});

socket.on("disconnect", () => {
  isRoomJoined = false;
  updateChatVisibility();
  if (roomValidationStatus !== "error") {
    errorMessage.textContent = "與伺服器連線中斷，正在嘗試重新連線";
    errorContainer.hidden = false;
  }
  console.log("與伺服器斷開連線");
});
socket.on("connect_error", (err) => {
  isRoomJoined = false;
  updateChatVisibility();
  if (roomValidationStatus !== "error") {
    errorMessage.textContent = "無法連線至聊天室，正在嘗試重新連線";
    errorContainer.hidden = false;
  }
  console.error("Socket.IO 連線失敗", err);
});

socket.on("message:receive", (data) => {
  console.log("收到聊天室訊息：", data);
  const isSelf = data.senderId === socket.id;
  renderMessage({
    sender: isSelf ? "我" : "訪客",
    text: data.text,
    isSelf: isSelf,
    time: new Date().toLocaleTimeString("zh-TW", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }),
  });
});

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

const tutorialTargets = [statusBar, messageForm, messageList, closeButton];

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
  } else if (tutorialIndex === 2) {
    tooltip.style.top = `${rect.top + 80}px`;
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
    roomValidationStatus = "pending";
    updateChatVisibility();
    const response = await fetch(`/rooms/${roomId}`);
    const data = await response.json();
    if (!response.ok) {
      roomValidationStatus = "error";
      errorMessage.textContent = data.message;
      chatContainer.hidden = true;
      errorContainer.hidden = false;
      updateChatVisibility();
      return false;
    }
    roomValidationStatus = "success";
    console.log("聊天室驗證成功:", data);
    updateChatVisibility();
    startCountdown(data.expiresAt);
    return true;
  } catch (error) {
    roomValidationStatus = "error";
    updateChatVisibility();
    console.error("查詢聊天室失敗", error);
    chatContainer.hidden = true;
    errorMessage.textContent = "無法連線至伺服器，請稍後再試";
    errorContainer.hidden = false;
    return false;
  }
}
if (!roomId) {
  errorMessage.textContent = "網址缺少聊天室 ID";
  chatContainer.hidden = true;
  errorContainer.hidden = false;
}

let countdownTimer = null;
let expirationRetryTimer = null;
let isVerifyingExpiration = false;

function startCountdown(expiresAt) {
  if (countdownTimer !== null) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }

  if (expirationRetryTimer !== null) {
    clearTimeout(expirationRetryTimer);
    expirationRetryTimer = null;
  }

  function updateCountdown() {
    if (roomExpired) {
      return;
    }

    const totalSeconds = Math.max(
      0,
      Math.ceil((expiresAt - Date.now()) / 1000),
    );

    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");

    remainingTime.textContent = `${minutes}:${seconds}`;

    if (totalSeconds === 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;

      verifyRoomExpiration();
    }
  }

  countdownTimer = setInterval(updateCountdown, 1000);
  updateCountdown();
}

async function verifyRoomExpiration() {
  if (roomExpired || isVerifyingExpiration || !roomId) {
    return;
  }

  isVerifyingExpiration = true;

  try {
    const response = await fetch(`/rooms/${encodeURIComponent(roomId)}`, {
      cache: "no-store",
    });
    if (roomExpired) {
      return;
    }

    if (response.status === 404) {
      const data = await response.json();

      if (data.message === "聊天室已過期") {
        handleRoomExpired();
        return;
      }
      console.warn("聊天室驗證回傳其他狀態：", data.message);
      return;
    }
    if (!response.ok) {
      console.error("重新驗證失敗：", response.status);
    }
  } catch (error) {
    console.log("重新驗證聊天室時發生錯誤：", error);
  } finally {
    isVerifyingExpiration = false;

    if (!roomExpired && expirationRetryTimer === null) {
      expirationRetryTimer = setTimeout(() => {
        expirationRetryTimer = null;
        verifyRoomExpiration();
      }, 3000);
    }
  }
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
let isSending = false;
if (messageForm) {
  messageForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = message.value.trim();
    if (text === "") {
      return;
    }

    if (!isRoomJoined) {
      return;
    }
    if (isSending) {
      return;
    }
    isSending = true;
    socket
      .timeout(5000)
      .emit("message:send", { roomId, text }, (err, response) => {
        isSending = false;
        if (err) {
          alert("訊息發送逾時，請確認訊息是否送達");
          return;
        }
        console.log("訊息發送結果：", response);
        if (response.success === true && message.value.trim() === text) {
          message.value = "";
        }
        if (response.success === false) {
          alert(response.message);
        }
      });
  });
}
