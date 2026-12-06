import React, { useState } from "react";
import { PlayCircle, CheckCircle2, Video } from "lucide-react";
import Modal from "../common/Modal";
import { getVideoEmbed } from "../../utils/courseHelpers";

export function InteractiveVideoPlayerModal({ video, onClose, onMarkCompleted }) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState("1x");
  const [progressSec, setProgressSec] = useState(480);
  const embed = getVideoEmbed(video.videoUrl);

  return (
    <Modal onClose={onClose}>
      <div className="modal-title-bar">
        <div>
          <h2>{video.title}</h2>
          <p>{video.course} · {video.chapter} · Duration: {video.duration}</p>
        </div>
      </div>

      {embed.type === "youtube" || embed.type === "gdrive" || embed.type === "vimeo" || embed.type === "iframe" ? (
        <div style={{ marginBottom: "14px", borderRadius: "12px", overflow: "hidden", background: "#000" }}>
          <iframe
            className="video-youtube-embed"
            src={embed.embedUrl}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : embed.type === "direct" ? (
        <div style={{ marginBottom: "14px", borderRadius: "12px", overflow: "hidden", background: "#000" }}>
          <video
            className="video-direct-player"
            src={embed.url}
            controls
            autoPlay
          />
        </div>
      ) : (
        <div className="video-sim-player">
          <div className="video-sim-screen">
            <PlayCircle size={64} color="#c084fc" />
            <p style={{ marginTop: "12px", color: "#ddd6fe", fontSize: "12px" }}>
              {isPlaying ? "▶ Streaming lecture video in 1080p HD..." : "⏸ Video Paused"}
            </p>
          </div>
          <div className="progress" style={{ margin: "14px 0" }}>
            <i style={{ width: `${Math.min(100, Math.round((progressSec / 1200) * 100))}%` }} />
          </div>
          <div className="video-sim-controls">
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <button className="play-btn" onClick={() => setIsPlaying(!isPlaying)} title={isPlaying ? "Pause" : "Play"}>
                {isPlaying ? "⏸" : "▶"}
              </button>
              <span style={{ fontSize: "11px", color: "#9ca3af" }}>08:00 / {video.duration}</span>
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              {["1x", "1.25x", "1.5x", "2x"].map(s => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "6px",
                    fontSize: "10px",
                    background: speed === s ? "#7e22ce" : "#1f2937",
                    color: "#fff"
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "18px" }}>
        <button className="btn primary" onClick={onMarkCompleted}>
          <CheckCircle2 size={16} /> Mark as Completed
        </button>
        <button className="btn secondary" onClick={onClose}>
          Close Player
        </button>
      </div>
    </Modal>
  );
}
export default InteractiveVideoPlayerModal;
