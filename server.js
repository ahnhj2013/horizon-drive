const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

const PORT = process.env.PORT || 3000;

// 루트에 있는 index.html 제공
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// 실시간 접속 플레이어 저장
const players = {};

io.on("connection", (socket) => {
  // 로그인 후 플레이어 입장
  socket.on("join", (data) => {
    players[socket.id] = {
      id: socket.id,
      username: data.username || "Driver",
      loc: data.loc || "coast",
      car: data.car || "sedan",
      color: data.color || "#ef4444",
      x: 0,
      y: 0,
      z: 0,
      heading: 0
    };
    io.emit("onlineCount", Object.keys(players).length);
    socket.emit("allPlayers", players);
    socket.broadcast.emit("playerJoined", players[socket.id]);
  });

  // 주행 위치 및 차량 상태 동기화
  socket.on("move", (data) => {
    const p = players[socket.id];
    if (!p) return;
    p.x = data.x;
    p.y = data.y;
    p.z = data.z;
    p.heading = data.heading;
    p.loc = data.loc;
    p.car = data.car;
    p.color = data.color;
    socket.broadcast.emit("playerMoved", p);
  });

  // 퇴장 처리
  socket.on("disconnect", () => {
    if (players[socket.id]) {
      delete players[socket.id];
      io.emit("playerLeft", socket.id);
      io.emit("onlineCount", Object.keys(players).length);
    }
  });
});

server.listen(PORT, () => {
  console.log(`HORIZON DRIVE server running on port ${PORT}`);
});
