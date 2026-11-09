const form = document.querySelector(".message-form");
const message = document.querySelector("#message");
const messages = document.querySelector(".messages");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = message.value.trim();
  if (text === "") {
    console.log("不能傳送空白訊息");
    return;
  }
  console.log("符合傳送條件");

  const newMessage = document.createElement("article");
  const sender = document.createElement("p");
  const messageText = document.createElement("p");
  newMessage.append(sender, messageText);
  sender.textContent = "我";
  messageText.textContent = text;
  newMessage.classList.add("message", "self");
  sender.classList.add("sender");
  messageText.classList.add("message-text");
  messages.append(newMessage);
  message.value = "";
});
