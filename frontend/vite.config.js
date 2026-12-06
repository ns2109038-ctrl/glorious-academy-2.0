import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0", // Expose to local network (phones, tablets on Wi-Fi)
    port: 5173,
    cors: true,
    allowedHosts: true, // Allow Cloudflare tunnel, ngrok, localtunnel, and all custom hosts
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        secure: false
      },
      "/socket.io": {
        target: "http://localhost:5000",
        ws: true,
        changeOrigin: true,
        secure: false
      }
    }
  }
});
