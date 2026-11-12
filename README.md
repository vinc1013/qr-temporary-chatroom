# QR Code Temporary Real-Time Chatroom

## 專題介紹

這是一個不需要註冊帳號的臨時即時聊天室。

使用者可以建立臨時聊天室，產生 QR Code 並分享給其他人。受邀者掃描 QR Code 後，即可進入聊天室進行即時文字交流。

本專題以 Junior Frontend Engineer 求職作品集為目標，練習 JavaScript、REST API、Socket.IO，以及前後端整合。

## 使用技術

### Frontend

- HTML5
- CSS3
- JavaScript（Vanilla JS）
- Socket.IO Client
- QR Code 產生函式庫

### Backend

- Node.js
- Express
- Socket.IO Server
- JavaScript Map（暫存聊天室資料）

### 開發工具

- VS Code
- Git / GitHub
- npm
- Chrome DevTools

## 核心功能（規劃）

- 不需要註冊即可建立聊天室
- 建立聊天室後產生 QR Code
- 建立者可直接進入聊天室
- 受邀者透過掃描 QR Code 加入
- 多人即時文字聊天
- 聊天室建立後最多有效 60 分鐘
- 任何聊天室成員可手動關閉聊天室
- 聊天室失效時阻止加入與傳送訊息
- 加入聊天室後顯示功能介紹視窗
- 使用者可長按收回自己發送的訊息

## 開發進度

專題目前開發中。

- [ ] 完成前端介面與 RWD
- [ ] 完成 Express REST API
- [ ] 完成 Socket.IO 即時通訊
- [ ] 完成 QR Code 產生與加入流程
- [ ] 完成聊天室有效期限與手動關閉
- [ ] 完成訊息收回
- [ ] 完成測試與部署

> 此清單為開發追蹤用途，應依照實際完成狀況更新。

## 系統設計原則

- 聊天室 ID 由伺服器產生。
- 伺服器負責判斷聊天室是否有效。
- 聊天室有效期限自建立時間起計算，最長 60 分鐘。
- 前端倒數計時僅用於顯示，不能決定聊天室是否有效。
- 伺服器必須驗證加入聊天室與傳送訊息的請求。

## 已知限制

- MVP 不提供會員註冊與登入功能。
- 聊天室資料暫存在伺服器記憶體中，不使用資料庫。
- 伺服器重新啟動後，原有聊天室資料會遺失。
- 第一版僅支援文字訊息，不支援圖片與檔案傳輸。

## 專案狀態

🚧 開發中（Work in Progress）

正式 Demo 網址與操作截圖將於專題完成後補上。
