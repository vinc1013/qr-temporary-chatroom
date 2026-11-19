const slides = document.querySelectorAll(".carousel > div");
const createBtn = document.querySelector(".creat-btn");
const inviteModal = document.querySelector("#invite-modal");
const qrCode = document.querySelector("#qr-code");
const enterBtn = document.querySelector("#enter-room-btn");
const saveBtn = document.querySelector("#save-qr-btn");

let currentInviteUrl = null;

enterBtn.addEventListener("click", () => {
  if (!currentInviteUrl) {
    console.log("沒有聊天室網址");
    return;
  }
  window.location.href = currentInviteUrl;
});

saveBtn.addEventListener("click", () => {
  const qrCanvas = document.querySelector("#qr-code canvas");
  if (!qrCanvas) {
    console.log("找不到QR Code 圖片");
    return;
  }
  const imageUrl = qrCanvas.toDataURL("image/png");

  const downloadLink = document.createElement("a");
  downloadLink.href = imageUrl;
  downloadLink.download = "chatroom-qr.png";
  downloadLink.click();
});

let currentIndex = 0;

function showSlides() {
  slides.forEach((slide, index) => {
    if (index === currentIndex) {
      slide.style.opacity = "1";
      slide.style.pointerEvents = "auto";
    } else {
      slide.style.opacity = "0";
      slide.style.pointerEvents = "none";
    }
  });
}
showSlides();

setInterval(() => {
  currentIndex = (currentIndex + 1) % slides.length;
  showSlides();
}, 2500);

if (createBtn) {
  createBtn.addEventListener("click", () => {
    createRoom();
  });
}

async function createRoom() {
  try {
    const response = await fetch("/rooms", {
      method: "POST",
    });
    if (!response.ok) {
      throw new Error("建立聊天室失敗");
    }
    const data = await response.json();
    const inviteUrl = new URL(
      `chat.html?roomId=${data.roomId}`,
      window.location.href,
    ).href;

    currentInviteUrl = inviteUrl;

    qrCode.replaceChildren();
    inviteModal.hidden = false;
    new QRCode(qrCode, {
      text: inviteUrl,
    });
    // window.location.href = `chat.html?roomId=${data.roomId}`;
  } catch (error) {
    console.log("發生錯誤:", error);
  }
}
