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
const guestStorageKey = `chat:guest:${roomId}`;
const resumeStorageKey = `chat:resume:${roomId}`;
const tutorialStorageKey = `chat:tutorial:${roomId}`;
const renderedMessageIds = new Set();
const chatContainer = document.querySelector("#chat-container");
const errorContainer = document.querySelector("#error-container");
const errorMessage = document.querySelector("#error-message");
const messageList = document.querySelector(".messages");
const onlineCount = document.querySelector("#onlineCount");
const remainingTime = document.querySelector("#remainingTime");
const recallMenu = document.querySelector("#recall-menu");
const recallMessageBtn = document.querySelector("#recall-message-btn");
const socket = io();

let selectedMessageId = null;
let guestId = roomId ? sessionStorage.getItem(guestStorageKey) : null;
let resumeToken = roomId ? sessionStorage.getItem(resumeStorageKey) : null;
let guestNumber = null;
let isRoomJoined = false;
let roomValidationStatus = "pending";
let hasShownTutorial = sessionStorage.getItem(tutorialStorageKey) === "true";
let roomExpired = false;
let roomClosed = false;
let isClosingRoom = false;

closeButton.addEventListener("click", () => {
  if (!isRoomJoined || roomExpired || isClosingRoom) {
    return;
  }

  const confirmed = window.confirm(
    "確定要關閉聊天室嗎？關閉後所有成員都無法再加入或傳送訊息。",
  );

  if (!confirmed) {
    return;
  }

  if (!socket.connected) {
    window.alert("目前與伺服器斷線，請稍後再試");
    return;
  }

  isClosingRoom = true;
  closeButton.disabled = true;

  socket.timeout(5000).emit("room:close", { roomId }, (err, response) => {
    isClosingRoom = false;

    if (err) {
      if (!roomExpired && !roomClosed) {
        closeButton.disabled = false;
        window.alert("關閉聊天室逾時，請確認聊天室狀態後再試");
      }
      return;
    }

    if (!response?.success) {
      if (response?.message === "聊天室已關閉") {
        handleRoomClosed();
        return;
      }
      closeButton.disabled = false;
      window.alert(response?.message || "關閉聊天室失敗");
      return;
    }
  });
});

function updateChatVisibility() {
  if (
    roomValidationStatus === "success" &&
    isRoomJoined &&
    !roomExpired &&
    !roomClosed
  ) {
    chatContainer.hidden = false;
    errorContainer.hidden = true;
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

  if (!roomId || roomExpired || roomClosed) {
    return;
  }
  const connectionId = socket.id;
  const isValid = await checkRoom();
  if (!isValid || roomExpired || roomClosed) {
    return;
  }
  if (!socket.connected || socket.id !== connectionId) {
    return;
  }

  socket
    .timeout(5000)
    .emit("room:join", { roomId, guestId, resumeToken }, (err, response) => {
      if (err) {
        isRoomJoined = false;
        updateChatVisibility();
        errorMessage.textContent = "加入聊天室逾時，請重新整理後再試";
        errorContainer.hidden = false;
        return;
      }
      if (!response.success) {
        isRoomJoined = false;
        updateChatVisibility();
        errorMessage.textContent = response.message;
        errorContainer.hidden = false;
        return;
      }
      guestId = response.guestId;
      resumeToken = response.resumeToken;
      guestNumber = response.guestNumber;

      sessionStorage.setItem(guestStorageKey, guestId);
      sessionStorage.setItem(resumeStorageKey, resumeToken);

      const historyMessages = Array.isArray(response.messages)
        ? response.messages
        : [];
      if (Array.isArray(response.messages)) {
        syncMessageHistory(historyMessages);
      }
      historyMessages.forEach((message) => {
        renderServerMessage(message);
      });

      isRoomJoined = true;
      updateChatVisibility();

      messages.scrollTop = messages.scrollHeight;

      if (!hasShownTutorial) {
        hasShownTutorial = true;
        sessionStorage.setItem(tutorialStorageKey, "true");
        showTutorial();
      }
    });
});

function clearGuestIdentity() {
  guestId = null;
  resumeToken = null;
  guestNumber = null;
  sessionStorage.removeItem(guestStorageKey);
  sessionStorage.removeItem(resumeStorageKey);
  renderedMessageIds.clear();
}

function handleRoomClosed() {
  if (roomExpired || roomClosed) {
    return;
  }

  roomClosed = true;
  isRoomJoined = false;
  roomValidationStatus = "error";
  clearGuestIdentity();

  if (countdownTimer !== null) {
    clearTimeout(countdownTimer);
    countdownTimer = null;
  }
  if (expirationRetryTimer !== null) {
    clearTimeout(expirationRetryTimer);
    expirationRetryTimer = null;
  }

  overlay.hidden = true;
  tooltip.hidden = true;

  tutorialTargets.forEach((target) => {
    target.classList.remove("tutorial-active");
  });

  closeButton.disabled = true;

  updateChatVisibility();
  errorMessage.textContent = "聊天室已關閉";
  errorContainer.hidden = false;
}

function handleRoomExpired() {
  if (roomClosed || roomExpired) {
    return;
  }

  roomExpired = true;
  isRoomJoined = false;
  roomValidationStatus = "error";
  clearGuestIdentity();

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

  handleRoomExpired();
});

socket.on("room:closed", (data) => {
  if (data?.roomId !== roomId) {
    console.warn("收到其他聊天室的關閉通知");
    return;
  }

  handleRoomClosed();
});

socket.on("disconnect", () => {
  isRoomJoined = false;
  updateChatVisibility();
  if (roomValidationStatus !== "error") {
    errorMessage.textContent = "與伺服器連線中斷，正在嘗試重新連線";
    errorContainer.hidden = false;
  }
});
socket.on("connect_error", (err) => {
  isRoomJoined = false;
  updateChatVisibility();
  if (roomValidationStatus !== "error") {
    errorMessage.textContent = "無法連線至聊天室，正在嘗試重新連線";
    errorContainer.hidden = false;
  }
});

socket.on("message:receive", (data) => {
  renderServerMessage(data);
});

socket.on("message:recalled", (data) => {
  if (data.roomId !== roomId) {
    return;
  }
  const messageId = data.messageId;

  const messageElement = messages.querySelector(
    `[data-message-id="${messageId}"]`,
  );
  if (messageElement) {
    messageElement.remove();
  }
  renderedMessageIds.delete(messageId);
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
    tooltip.style.top = `${rect.top + 250}px`;
  } else if (tutorialIndex === 3) {
    tooltip.style.top = `${rect.bottom + 40}px`;
  } else {
    tooltip.style.top = `${rect.bottom + 12}px`;
  }
}

function showTutorial() {
  overlay.hidden = false;
  tooltip.hidden = false;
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
  if (roomExpired || roomClosed) {
    return false;
  }

  try {
    roomValidationStatus = "pending";
    updateChatVisibility();
    const response = await fetch(`/rooms/${encodeURIComponent(roomId)}`, {
      cache: "no-store",
    });
    const data = await response.json();
    if (roomExpired || roomClosed) {
      return false;
    }

    if (!response.ok) {
      if (data.message === "聊天室已過期") {
        handleRoomExpired();
        return false;
      }

      if (data.message === "聊天室已關閉") {
        handleRoomClosed();
        return false;
      }

      roomValidationStatus = "error";
      isRoomJoined = false;

      errorMessage.textContent = data.message || "無法加入聊天室";
      chatContainer.hidden = true;
      errorContainer.hidden = false;
      updateChatVisibility();
      return false;
    }
    roomValidationStatus = "success";
    updateChatVisibility();
    startCountdown(data.expiresAt);
    return true;
  } catch (error) {
    if (roomExpired || roomClosed) {
      return false;
    }
    roomValidationStatus = "error";
    isRoomJoined = false;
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
  if (roomExpired || roomClosed || isVerifyingExpiration || !roomId) {
    return;
  }

  isVerifyingExpiration = true;

  try {
    const response = await fetch(`/rooms/${encodeURIComponent(roomId)}`, {
      cache: "no-store",
    });
    if (roomExpired || roomClosed) {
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
  } finally {
    isVerifyingExpiration = false;

    if (!roomExpired && !roomClosed && expirationRetryTimer === null) {
      expirationRetryTimer = setTimeout(() => {
        expirationRetryTimer = null;
        verifyRoomExpiration();
      }, 3000);
    }
  }
}

function openRecallMenu(messageId, messageBubble) {
  selectedMessageId = messageId;
  recallMenu.showModal();
  const rect = messageBubble.getBoundingClientRect();
  const gap = 3;
  const offsetX = 25;

  recallMenu.style.top = `${Math.max(
    0,
    rect.top - recallMenu.offsetHeight - gap,
  )}px`;

  recallMenu.style.left = `${Math.max(0, rect.left - offsetX)}px`;
}

function closeRecallMenu() {
  recallMenu.close();
  selectedMessageId = null;
}

//負責替指定的訊息綁定長按功能
function bindMessageLongPress(messageElement, messageBubble) {
  let timer = null;
  let startX = 0;
  let startY = 0;

  //建立取消長按的函式
  function cancelLongPress() {
    clearTimeout(timer);
    timer = null;
  }
  messageBubble.addEventListener("pointerdown", (event) => {
    //isPrimary 主要用來區分同一種指標類型中的主要指標與其他指標
    if (!event.isPrimary || event.button !== 0) {
      return;
    }

    cancelLongPress();

    startX = event.clientX;
    startY = event.clientY;

    timer = setTimeout(() => {
      openRecallMenu(messageElement.dataset.messageId, messageBubble);
      timer = null;
    }, 500);
  });
  messageBubble.addEventListener("pointermove", (event) => {
    const distance = Math.hypot(event.clientX - startX, event.clientY - startY);
    //判斷使用者到底是在長按訊息，還是在滑動聊天室
    if (distance > 10) {
      cancelLongPress();
    }
  });

  messageBubble.addEventListener("pointerup", cancelLongPress);
  messageBubble.addEventListener("pointerleave", cancelLongPress);
  messageBubble.addEventListener("pointercancel", cancelLongPress);

  messageBubble.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });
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
  newMessage.dataset.messageId = data.messageId;
  if (data.isSelf === true) {
    newMessage.classList.add("self");
  } else {
    newMessage.classList.add("other");
  }

  sender.classList.add("sender");
  messageText.classList.add("message-text");
  messageBody.classList.add("message-body");
  time.classList.add("time");
  if (data.isSelf === true && data.messageId) {
    bindMessageLongPress(newMessage, messageText);
  }
  messages.append(newMessage);
  messages.scrollTop = messages.scrollHeight;
}

function renderServerMessage(message) {
  if (roomClosed || roomExpired) {
    return;
  }
  if (
    typeof message?.messageId !== "string" ||
    message.messageId.trim() === ""
  ) {
    return;
  }
  if (renderedMessageIds.has(message.messageId)) {
    return;
  }
  const isSelf = message.senderId === guestId;
  renderMessage({
    messageId: message.messageId,
    sender: isSelf ? "我" : `訪客 ${message.senderNumber}`,
    text: message.text,
    isSelf: isSelf,
    time: new Date(message.createdAt).toLocaleTimeString("zh-TW", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }),
  });
  renderedMessageIds.add(message.messageId);
}

function syncMessageHistory(historyMessages) {
  const serverMessageIds = new Set(
    historyMessages.map((message) => {
      return message.messageId;
    }),
  );
  const messageElements = messages.querySelectorAll("[data-message-id]");
  messageElements.forEach((messageElement) => {
    const messageId = messageElement.dataset.messageId;

    if (!serverMessageIds.has(messageId)) {
      messageElement.remove();
      renderedMessageIds.delete(messageId);
    }
  });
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
        if (response.success === true && message.value.trim() === text) {
          message.value = "";
        }
        if (response.success === false) {
          alert(response.message);
        }
      });
  });
}

recallMenu.addEventListener("click", (event) => {
  const rect = recallMenu.getBoundingClientRect();

  const isOutside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;

  if (event.target === recallMenu && isOutside) {
    closeRecallMenu();
  }
});

recallMenu.addEventListener("close", () => {
  selectedMessageId = null;
});

recallMessageBtn.addEventListener("click", () => {
  if (!selectedMessageId) {
    return;
  }

  socket.emit(
    "message:recall",
    {
      roomId,
      messageId: selectedMessageId,
    },
    (response) => {
      if (!response?.success) {
        console.error(response?.message);
        closeRecallMenu();
        return;
      }
      closeRecallMenu();
    },
  );
});
