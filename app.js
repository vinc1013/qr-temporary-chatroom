const form = document.querySelector(".message-form");
const message = document.querySelector("#message");
const messages = document.querySelector(".messages");
const chatMessages = [];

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
