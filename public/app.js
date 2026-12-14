const slides = document.querySelectorAll(".carousel > div");
const createBtn = document.querySelector(".creat-btn");
const inviteModal = document.querySelector("#invite-modal");
const qrCode = document.querySelector("#qr-code");
const enterBtn = document.querySelector("#enter-room-btn");
const saveBtn = document.querySelector("#save-qr-btn");

let currentInviteUrl = null;

enterBtn.addEventListener("click", () => {
  if (!currentInviteUrl) {
    return;
  }
  window.location.href = currentInviteUrl;
});

saveBtn.addEventListener("click", async () => {
  const qrCanvas = document.querySelector("#qr-code canvas");

  if (!qrCanvas) {
    alert("找不到 QR Code 圖片");
    return;
  }

  const imageUrl = qrCanvas.toDataURL("image/png");

  const base64 = imageUrl.split(",")[1];

  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

  const file = new File([bytes], "chatroom-qr.png", { type: "image/png" });

  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

  if (
    isTouchDevice &&
    navigator.share &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
      });
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("圖片分享失敗：", error);
        alert("無法開啟圖片分享，請重新嘗試");
      }
    }

    return;
  }

  const downloadLink = document.createElement("a");

  downloadLink.href = imageUrl;
  downloadLink.download = "chatroom-qr.png";

  document.body.append(downloadLink);
  downloadLink.click();
  downloadLink.remove();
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
  } catch (error) {}
}
