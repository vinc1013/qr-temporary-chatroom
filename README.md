# QR Code 臨時即時聊天室

QR Code Temporary Real-Time Chatroom

免註冊｜掃碼即聊｜即時通訊｜60 分鐘自動到期

## 01｜專案介紹 Project Overview

本專案是一個免註冊的臨時即時聊天室，
使用者可以快速建立聊天室，並透過 QR Code
或邀請連結邀請其他使用者加入，進行多人即時文字通訊。

聊天室最長存在 60 分鐘，
也可以由聊天室成員提前手動關閉。

本專案以個人作品集為開發目標，
實踐從需求分析、系統設計、前後端開發、
功能測試到正式雲端部署的完整開發流程。

## 02｜線上展示 Live Demo

- 正式網站：[Live Demo](https://qr-temporary-chatroom.onrender.com)
- GitHub：[Repository](https://github.com/vinc1013/qr-temporary-chatroom)
- 專案類型：個人全端開發專題
- 部署平台：Render
- 開發與部署完成：2026/12/14

## 03｜核心功能 Features

- 免註冊建立臨時聊天室
- 產生專屬 QR Code 與邀請連結
- 掃描 QR Code 加入聊天室
- 多人即時文字通訊
- 不同聊天室的訊息隔離
- 在線人數顯示
- 聊天室剩餘時間顯示
- 60 分鐘自動到期
- 手動關閉聊天室
- 無效、過期及已關閉房間處理
- 斷線與重新連線處理
- RWD 響應式網頁設計

## 04｜使用技術 Tech Stack

### Frontend

- HTML5
- CSS3
- Vanilla JavaScript
- Fetch API
- QR Code Library
- Socket.IO Client

### Backend

- Node.js
- Express
- REST API
- Socket.IO Server
- In-memory Data Storage

### Development Tools

- Visual Studio Code
- Git / GitHub
- npm
- Chrome DevTools

### Deployment

- Render

## 05｜系統架構 System Architecture

```mermaid
flowchart TD
    A[使用者瀏覽器] <-->|HTTP| B[Express REST API]
    A <-->|即時事件| C[Socket.IO Server]
    B <--> D[伺服器記憶體]
    C <--> D
```

### REST API

| Method | Endpoint       | Description |
| ------ | -------------- | ----------- |
| POST   | /rooms         | 建立聊天室  |
| GET    | /rooms/:roomId | 查詢聊天室  |

### Socket.IO Events

| Event           | Description    |
| --------------- | -------------- |
| room:join       | 加入聊天室     |
| room:count      | 更新在線人數   |
| message:send    | 傳送訊息       |
| message:receive | 接收訊息       |
| room:close      | 關閉聊天室     |
| room:closed     | 聊天室關閉通知 |
| room:expired    | 聊天室到期通知 |

## 06｜專案畫面 Screenshots

<!-- 補上最終版網站截圖 -->

### 首頁

<!-- ![Home](docs/screenshots/home.png) -->

### QR Code 邀請畫面

<!-- ![QR Code](docs/screenshots/qrcode.png) -->

### 桌機版聊天室

<!-- ![Desktop](docs/screenshots/desktop.png) -->

### 手機版聊天室

<!-- ![Mobile](docs/screenshots/mobile.png) -->

## 07｜本機啟動 Getting Started

### 環境需求

- Node.js
- npm
- Git

### 安裝套件

```bash
npm install --prefix backend
```

### 啟動伺服器

```bash
npm start --prefix backend
```

### 開啟網站

```text
http://localhost:3000
```

## 08｜專案限制 Limitations

- 不使用會員註冊與登入系統。
- 聊天室資料暫存於伺服器記憶體。
- 伺服器重新啟動後，聊天室資料將會遺失。
- 不提供永久聊天紀錄。
- 不提供訊息收回、圖片及檔案傳送功能。
- 尚未進行大規模多人連線壓力測試。
- 本專案以學習及作品集展示為主要目的。

## 09｜技術開發紀錄 Development Blog

透過重新閱讀專案原始碼、拆解程式語法、
整理系統架構與資料流程，深入理解各項技術的運作原理，
並記錄開發過程中的問題與解決方式。

| No. | 文章主題                     | Status |
| --- | ---------------------------- | ------ |
| 01  | 專題規劃與需求分析           | 待撰寫 |
| 02  | 系統架構與前後端資料流       | 待撰寫 |
| 03  | HTML、CSS 與 RWD 響應式設計  | 待撰寫 |
| 04  | JavaScript、DOM 與事件處理   | 待撰寫 |
| 05  | Node.js、Express 與 REST API | 待撰寫 |
| 06  | QR Code 與聊天室邀請機制     | 待撰寫 |
| 07  | Socket.IO 即時通訊原理與實作 | 待撰寫 |
| 08  | 聊天室生命週期與狀態管理     | 待撰寫 |
| 09  | 資料管理、訪客身分與例外處理 | 待撰寫 |
| 10  | 雲端部署、測試與專案回顧     | 待撰寫 |

---

Developed as a personal portfolio project in 2026.
