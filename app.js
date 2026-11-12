const createBtn = document.querySelector(".creat-btn");

if (createBtn) {
  createBtn.addEventListener("click", () => {
    createRoom();
  });
}
async function createRoom() {
  try {
    const response = await fetch("http://localhost:3000/rooms", {
      method: "POST",
    });
    if (!response.ok) {
      throw new Error("建立聊天室失敗");
    }
    const data = await response.json();
    console.log("建立聊天室成功");
    console.log("roomId:", data.roomId);
    window.location.href = `chat.html?roomId=${data.roomId}`;
  } catch (error) {
    console.log("發生錯誤:", error);
  }
}
