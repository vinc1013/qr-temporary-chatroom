const form = document.querySelector(".message-form");
const message = document.querySelector("#message");
const messages = document.querySelector(".messages");
const params = new URLSearchParams(window.location.search);
const roomId = params.get("roomId");
console.log("目前聊天室ID:", roomId);

const chatMessages = [];
const chatContainer = document.querySelector("#chat-container");
const errorContainer = document.querySelector("#error-container");
const errorMessage = document.querySelector("#error-message");

async function checkRoom() {
  try {
    const response = await fetch(`http://localhost:3000/rooms/${roomId}`);
    console.log("HTTP 狀態碼:", response.status);
    const data = await response.json();
    if (!response.ok) {
      errorMessage.textContent = data.message;
      chatContainer.hidden = true;
      errorContainer.hidden = false;
      return;
    }
    console.log("聊天室驗證成功:", data);
    console.log("聊天室資料", data);
    chatContainer.hidden = false;
    errorContainer.hidden = true;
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
