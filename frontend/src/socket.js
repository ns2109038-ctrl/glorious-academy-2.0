import { io } from "socket.io-client";

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    const apiUrl = import.meta.env.VITE_API_URL || "/api";
    const isAbsolute = /^https?:\/\//i.test(apiUrl);
    const socketUrl = isAbsolute ? apiUrl.replace(/\/api\/?$/, "") : "/";

    socketInstance = io(socketUrl, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      autoConnect: true,
      auth: (cb) => {
        try {
          cb({ token: localStorage.getItem("ga_token") || "" });
        } catch {
          cb({ token: "" });
        }
      }
    });
  }
  return socketInstance;
}

export function reconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance.connect();
  }
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
