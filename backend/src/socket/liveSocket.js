import { Server } from "socket.io";
import { prisma } from "../config/db.js";
import { config } from "../config/env.js";
import { verifyToken } from "../utils/jwt.js";

const liveRooms = new Map();
let ioInstance = null;

function getOrCreateRoom(roomId, meta = {}) {
  const key = String(roomId);
  if (!liveRooms.has(key)) {
    liveRooms.set(key, {
      roomId: key,
      title: meta.title || "Live Class",
      teacherName: meta.teacherName || "Faculty Instructor",
      hostSocketId: null,
      isHostActive: false,
      participants: new Map()
    });
  }
  const room = liveRooms.get(key);
  if (meta.title) room.title = meta.title;
  if (meta.teacherName) room.teacherName = meta.teacherName;
  return room;
}

function serializeParticipants(room) {
  return Array.from(room.participants.values()).sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return a.joinedAt - b.joinedAt;
  });
}

function emitRoomParticipants(room) {
  if (!ioInstance) return;
  ioInstance.to(room.roomId).emit("live:participants", {
    roomId: room.roomId,
    hostSocketId: room.hostSocketId,
    isHostActive: room.isHostActive,
    participants: serializeParticipants(room)
  });
}

function leaveRoomCleanup(socket, roomId) {
  const key = String(roomId);
  const room = liveRooms.get(key);
  if (!room) return;

  const removed = room.participants.get(socket.id);
  if (!removed) return;

  room.participants.delete(socket.id);
  if (room.hostSocketId === socket.id) {
    room.hostSocketId = null;
    room.isHostActive = false;
  }

  socket.leave(key);
  emitRoomParticipants(room);

  socket.to(key).emit("live:participant-left", {
    roomId: key,
    socketId: socket.id,
    participant: removed
  });

  if (room.participants.size === 0) {
    liveRooms.delete(key);
  }
}

export function getLiveRoomStats() {
  const stats = {};
  for (const [roomId, room] of liveRooms.entries()) {
    stats[roomId] = {
      activeCount: room.participants.size,
      isHostActive: room.isHostActive
    };
  }
  return stats;
}

export function broadcastLiveClassAnnouncement(classData) {
  if (ioInstance) {
    ioInstance.emit("live:class-announced", classData);
  }
}

export function initLiveSocket(httpServer) {
  const corsOrigin = !config.frontendUrl || config.frontendUrl === "*"
    ? true
    : config.frontendUrl.split(",").map(s => s.trim()).filter(Boolean);

  ioInstance = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      credentials: true
    }
  });

  // Verify JWT token on every Socket.IO handshake so roles/identities cannot be spoofed
  ioInstance.use(async (socket, next) => {
    try {
      const rawToken = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
      const token = typeof rawToken === "string" ? rawToken.replace(/^Bearer\s+/i, "").trim() : "";
      if (!token) {
        return next(new Error("Authentication required"));
      }
      const decoded = verifyToken(token);
      const dbUser = await prisma.user.findUnique({
        where: { id: Number(decoded.id) },
        select: { id: true, name: true, email: true, role: true }
      });
      if (!dbUser) {
        return next(new Error("User account not found"));
      }
      socket.data.user = dbUser;
      next();
    } catch {
      next(new Error("Invalid or expired authentication token"));
    }
  });

  ioInstance.on("connection", (socket) => {
    const authUser = socket.data.user;

    socket.on("live:join-room", ({ roomId, sessionTitle, teacherName }) => {
      if (!roomId || !authUser) return;
      const key = String(roomId);
      const room = getOrCreateRoom(key, { title: sessionTitle, teacherName });

      const role = String(authUser.role || "STUDENT").toUpperCase();
      const isHost = role === "TEACHER" || role === "ADMIN";

      const participant = {
        socketId: socket.id,
        id: authUser.id,
        name: authUser.name || (isHost ? "Faculty Instructor" : "Student"),
        email: authUser.email || "",
        role,
        isHost,
        handRaised: false,
        joinedAt: Date.now()
      };

      socket.join(key);
      room.participants.set(socket.id, participant);

      if (isHost) {
        room.hostSocketId = socket.id;
        room.isHostActive = true;
        if (participant.name) room.teacherName = participant.name;
      }

      emitRoomParticipants(room);

      // Notify everyone else in the room (especially the teacher) that a student/member joined
      socket.to(key).emit("live:participant-joined", {
        roomId: key,
        participant,
        totalCount: room.participants.size
      });

      // WebRTC handshake triggers
      if (!isHost && room.hostSocketId && room.hostSocketId !== socket.id) {
        ioInstance.to(room.hostSocketId).emit("live:request-offer", {
          roomId: key,
          studentSocketId: socket.id,
          student: participant
        });
      } else if (isHost) {
        for (const [otherSocketId, member] of room.participants.entries()) {
          if (otherSocketId !== socket.id && !member.isHost) {
            socket.emit("live:request-offer", {
              roomId: key,
              studentSocketId: otherSocketId,
              student: member
            });
          }
        }
      }
    });

    socket.on("webrtc:offer", ({ targetSocketId, offer, roomId }) => {
      if (!targetSocketId || !offer) return;
      ioInstance.to(targetSocketId).emit("webrtc:offer", {
        roomId: String(roomId),
        fromSocketId: socket.id,
        offer
      });
    });

    socket.on("webrtc:answer", ({ targetSocketId, answer, roomId }) => {
      if (!targetSocketId || !answer) return;
      ioInstance.to(targetSocketId).emit("webrtc:answer", {
        roomId: String(roomId),
        fromSocketId: socket.id,
        answer
      });
    });

    socket.on("webrtc:ice-candidate", ({ targetSocketId, candidate, roomId }) => {
      if (!targetSocketId || !candidate) return;
      ioInstance.to(targetSocketId).emit("webrtc:ice-candidate", {
        roomId: String(roomId),
        fromSocketId: socket.id,
        candidate
      });
    });

    socket.on("live:chat-send", async ({ roomId, text }) => {
      if (!roomId || !text?.trim() || !authUser) return;
      const key = String(roomId);
      const cleanText = text.trim().slice(0, 1000);
      const upperRole = String(authUser.role || "STUDENT").toUpperCase();
      const msg = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        roomId: key,
        sender: authUser.name || "Student",
        role: upperRole,
        isInstructor: upperRole === "TEACHER" || upperRole === "ADMIN",
        senderSocketId: socket.id,
        text: cleanText,
        createdAt: new Date().toISOString()
      };

      ioInstance.to(key).emit("live:chat-message", msg);

      const numericClassId = Number(roomId);
      const numericUserId = Number(authUser.id);
      if (Number.isInteger(numericClassId) && numericClassId > 0 && Number.isInteger(numericUserId) && numericUserId > 0) {
        prisma.liveComment.create({
          data: {
            liveClassId: numericClassId,
            userId: numericUserId,
            text: cleanText
          }
        }).catch(() => {});
      }
    });

    socket.on("live:raise-hand", ({ roomId, raised }) => {
      const key = String(roomId);
      const room = liveRooms.get(key);
      if (!room) return;
      const member = room.participants.get(socket.id);
      if (!member) return;
      member.handRaised = Boolean(raised);
      emitRoomParticipants(room);

      if (room.hostSocketId && room.hostSocketId !== socket.id) {
        ioInstance.to(room.hostSocketId).emit("live:hand-update", {
          roomId: key,
          participant: member,
          raised: member.handRaised
        });
      }
    });

    socket.on("live:class-announced", (classData) => {
      if (!authUser || (authUser.role !== "TEACHER" && authUser.role !== "ADMIN")) return;
      if (classData) {
        socket.broadcast.emit("live:class-announced", classData);
      }
    });

    socket.on("live:invite-student", (payload) => {
      if (!authUser || (authUser.role !== "TEACHER" && authUser.role !== "ADMIN")) return;
      if (payload) {
        ioInstance.emit("live:student-invited", payload);
      }
    });

    socket.on("live:remove-student", ({ roomId, targetSocketId }) => {
      if (!authUser || (authUser.role !== "TEACHER" && authUser.role !== "ADMIN")) return;
      const key = String(roomId);
      const room = liveRooms.get(key);
      if (!room || room.hostSocketId !== socket.id) return;
      const targetSocket = ioInstance.sockets.sockets.get(targetSocketId);
      ioInstance.to(targetSocketId).emit("live:kicked", { roomId: key });
      if (targetSocket) {
        leaveRoomCleanup(targetSocket, key);
      }
    });

    socket.on("live:leave-room", ({ roomId }) => {
      if (roomId) leaveRoomCleanup(socket, roomId);
    });

    socket.on("disconnecting", () => {
      for (const roomId of socket.rooms) {
        if (roomId !== socket.id) {
          leaveRoomCleanup(socket, roomId);
        }
      }
    });
  });

  return ioInstance;
}
