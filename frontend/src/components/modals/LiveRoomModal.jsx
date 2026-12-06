import React, { useState, useEffect, useRef } from "react";
import {
  MessageCircle,
  Video,
  Mic,
  MicOff,
  VideoOff,
  Send,
  Monitor,
  Hand,
  PhoneOff,
  Maximize,
  Minimize,
  Users,
  UserPlus,
  Share2,
  Volume2,
  X
} from "lucide-react";
import Modal from "../common/Modal";
import { getTeacherName } from "../../utils/courseHelpers";
import { getSocket } from "../../socket";
import { safeGet } from "../../api";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ]
};

export function LiveRoomModal({ session, user, onClose, onSaveRecording, showToast }) {
  const role = String(user?.role || "STUDENT").toUpperCase();
  const isHost = role === "TEACHER" || role === "ADMIN";
  const roomId = String(session.id);

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [mediaStream, setMediaStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [remoteMuted, setRemoteMuted] = useState(false);
  const [cameraNotice, setCameraNotice] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  // Real-time room participants & invite state
  const [participants, setParticipants] = useState([]);
  const [isHostActive, setIsHostActive] = useState(isHost);
  const [rightTab, setRightTab] = useState(isHost ? "students" : "chat");
  const [registeredStudents, setRegisteredStudents] = useState([]);
  const [invitedIds, setInvitedIds] = useState({});

  const [chatMsgs, setChatMsgs] = useState([
    {
      sender: "System",
      text: `Welcome to "${session.title}"! Real-time classroom & chat connected.`,
      isSystem: true
    }
  ]);
  const [inputMsg, setInputMsg] = useState("");

  const videoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const videoBoxRef = useRef(null);
  const chatEndRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recordingMimeRef = useRef("video/webm");
  const localStreamRef = useRef(null);
  const displayStreamRef = useRef(null);
  const activeStreamRef = useRef(null);
  const recordingSecondsRef = useRef(0);
  const recordingFinalizedRef = useRef(false);

  // WebRTC PeerConnection refs
  const hostPeersRef = useRef(new Map());
  const studentPeerRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMsgs, rightTab]);

  useEffect(() => {
    const timer = setInterval(() => {
      recordingSecondsRef.current += 1;
      setRecordingSeconds(recordingSecondsRef.current);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatRecTime = (sec) => {
    const mins = Math.floor(sec / 60).toString().padStart(2, "0");
    const rem = (sec % 60).toString().padStart(2, "0");
    return `${mins}:${rem}`;
  };

  const getYouTubeEmbedUrl = (url) => {
    if (!url) return null;
    const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
    const id = (match && match[2].length === 11) ? match[2] : url.replace(/[^a-zA-Z0-9_-]/g, "");
    return `https://www.youtube.com/embed/${id}?autoplay=1&mute=0&rel=0`;
  };

  const startAutoRecording = (stream) => {
    if (!isHost || !stream || typeof MediaRecorder === "undefined") return;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") return;

    const preferredTypes = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "audio/webm"
    ];
    const supportedType = preferredTypes.find(t => {
      try { return MediaRecorder.isTypeSupported(t); } catch { return false; }
    });

    try {
      recordedChunksRef.current = [];
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);

      recordingMimeRef.current = recorder.mimeType || supportedType || "video/webm";
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      console.warn("Auto MediaRecorder could not start:", err);
    }
  };

  const createHostOfferForStudent = async (studentSocketId) => {
    const socket = socketRef.current;
    if (!socket || !isHost) return;

    if (hostPeersRef.current.has(studentSocketId)) {
      try { hostPeersRef.current.get(studentSocketId).close(); } catch {}
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    hostPeersRef.current.set(studentSocketId, pc);

    const streamToSend = activeStreamRef.current || localStreamRef.current;
    if (streamToSend) {
      streamToSend.getTracks().forEach(track => {
        pc.addTrack(track, streamToSend);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("webrtc:ice-candidate", {
          roomId,
          targetSocketId: studentSocketId,
          candidate: event.candidate
        });
      }
    };

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("webrtc:offer", {
        roomId,
        targetSocketId: studentSocketId,
        offer
      });
    } catch (err) {
      console.warn("WebRTC host offer error:", err);
    }
  };

  // Load registered students for Teacher's "Add / Invite Student" list & load past chat comments
  useEffect(() => {
    if (isHost) {
      safeGet("/live/students", []).then((list) => {
        if (Array.isArray(list)) setRegisteredStudents(list);
      });
    }
    const numericId = Number(session.id);
    if (Number.isInteger(numericId) && numericId > 0) {
      safeGet(`/live/${numericId}/comments`, []).then((comments) => {
        if (Array.isArray(comments) && comments.length > 0) {
          setChatMsgs(prev => [
            ...prev,
            ...comments.map(c => ({
              id: c.id,
              sender: c.user?.name || "Member",
              isInstructor: c.user?.role === "TEACHER" || c.user?.role === "ADMIN",
              text: c.text
            }))
          ]);
        }
      });
    }
  }, [isHost, session.id]);

  // Acquire Teacher camera/mic stream (only Teacher broadcasts; Students watch)
  useEffect(() => {
    let mounted = true;
    let localStream = null;

    if (isHost && session.broadcastType !== "youtube") {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
          .then(s => {
            if (!mounted) {
              s.getTracks().forEach(t => t.stop());
              return;
            }
            localStream = s;
            localStreamRef.current = s;
            activeStreamRef.current = s;
            setMediaStream(s);
            if (videoRef.current) {
              videoRef.current.srcObject = s;
            }
            startAutoRecording(s);

            // Re-offer to any students who already joined before camera initialized
            participants.filter(p => !p.isHost && p.socketId !== socketRef.current?.id)
              .forEach(p => createHostOfferForStudent(p.socketId));
          })
          .catch(() => {
            navigator.mediaDevices.getUserMedia({ audio: true })
              .then(as => {
                if (!mounted) {
                  as.getTracks().forEach(t => t.stop());
                  return;
                }
                localStream = as;
                localStreamRef.current = as;
                activeStreamRef.current = as;
                setMediaStream(as);
                setCameraNotice("Microphone connected! Broadcasting live audio to students.");
                startAutoRecording(as);
                participants.filter(p => !p.isHost && p.socketId !== socketRef.current?.id)
                  .forEach(p => createHostOfferForStudent(p.socketId));
              })
              .catch(() => {
                setCameraNotice("Studio mode active. Click 'Screen Share' or connect a mic/cam to stream.");
              });
          });
      }
    } else if (session.broadcastType === "youtube") {
      setIsRecording(true);
    }

    return () => {
      mounted = false;
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      if (displayStreamRef.current) {
        displayStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [isHost, session.broadcastType]);

  // Attach remote stream to Student video element
  useEffect(() => {
    if (!isHost && remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.play().catch(() => {
        setRemoteMuted(true);
      });
    }
  }, [isHost, remoteStream]);

  // Socket.IO room lifecycle & WebRTC signaling
  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    socket.emit("live:join-room", {
      roomId,
      user: {
        id: user?.id || `guest_${Date.now()}`,
        name: user?.name || (isHost ? "Faculty Instructor" : "Student"),
        email: user?.email || "",
        role
      },
      sessionTitle: session.title,
      teacherName: getTeacherName(session.teacher)
    });

    const onParticipants = (data) => {
      if (String(data.roomId) !== roomId) return;
      setParticipants(data.participants || []);
      setIsHostActive(Boolean(data.isHostActive));
    };

    const onParticipantJoined = ({ roomId: rId, participant }) => {
      if (String(rId) !== roomId || !participant) return;
      if (participant.socketId !== socket.id) {
        showToast(
          participant.isHost
            ? `👨‍🏫 Teacher ${participant.name} started the broadcast!`
            : `🎓 Student added: ${participant.name} joined the live class!`
        );
        setChatMsgs(prev => [
          ...prev,
          {
            sender: "System",
            text: `${participant.isHost ? "👨‍🏫" : "🎓"} ${participant.name} (${participant.role}) joined the class.`,
            isSystem: true
          }
        ]);
      }
    };

    const onParticipantLeft = ({ roomId: rId, socketId, participant }) => {
      if (String(rId) !== roomId) return;
      if (hostPeersRef.current.has(socketId)) {
        try { hostPeersRef.current.get(socketId).close(); } catch {}
        hostPeersRef.current.delete(socketId);
      }
      if (participant?.name) {
        setChatMsgs(prev => [
          ...prev,
          { sender: "System", text: `${participant.name} left the class.`, isSystem: true }
        ]);
      }
    };

    const onRequestOffer = ({ roomId: rId, studentSocketId }) => {
      if (String(rId) !== roomId || !isHost) return;
      createHostOfferForStudent(studentSocketId);
    };

    const onWebrtcOffer = async ({ roomId: rId, fromSocketId, offer }) => {
      if (String(rId) !== roomId || isHost) return;
      if (studentPeerRef.current) {
        try { studentPeerRef.current.close(); } catch {}
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      studentPeerRef.current = pc;

      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("webrtc:ice-candidate", {
            roomId,
            targetSocketId: fromSocketId,
            candidate: event.candidate
          });
        }
      };

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("webrtc:answer", {
          roomId,
          targetSocketId: fromSocketId,
          answer
        });
      } catch (err) {
        console.warn("WebRTC student answer error:", err);
      }
    };

    const onWebrtcAnswer = async ({ roomId: rId, fromSocketId, answer }) => {
      if (String(rId) !== roomId || !isHost) return;
      const pc = hostPeersRef.current.get(fromSocketId);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (err) {
          console.warn("WebRTC setRemoteDescription answer error:", err);
        }
      }
    };

    const onIceCandidate = async ({ roomId: rId, fromSocketId, candidate }) => {
      if (String(rId) !== roomId || !candidate) return;
      const pc = isHost ? hostPeersRef.current.get(fromSocketId) : studentPeerRef.current;
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {}
      }
    };

    const onChatMessage = (msg) => {
      if (String(msg.roomId) !== roomId) return;
      setChatMsgs(prev => [
        ...prev,
        {
          ...msg,
          isMine: msg.senderSocketId === socket.id
        }
      ]);
    };

    const onHandUpdate = ({ roomId: rId, participant, raised }) => {
      if (String(rId) !== roomId) return;
      if (raised && participant?.name) {
        showToast(`✋ ${participant.name} raised their hand!`, "info");
      }
    };

    const onKicked = ({ roomId: rId }) => {
      if (String(rId) !== roomId) return;
      showToast("You were removed from the live class by the instructor.", "info");
      onClose();
    };

    socket.on("live:participants", onParticipants);
    socket.on("live:participant-joined", onParticipantJoined);
    socket.on("live:participant-left", onParticipantLeft);
    socket.on("live:request-offer", onRequestOffer);
    socket.on("webrtc:offer", onWebrtcOffer);
    socket.on("webrtc:answer", onWebrtcAnswer);
    socket.on("webrtc:ice-candidate", onIceCandidate);
    socket.on("live:chat-message", onChatMessage);
    socket.on("live:hand-update", onHandUpdate);
    socket.on("live:kicked", onKicked);

    return () => {
      socket.emit("live:leave-room", { roomId });
      socket.off("live:participants", onParticipants);
      socket.off("live:participant-joined", onParticipantJoined);
      socket.off("live:participant-left", onParticipantLeft);
      socket.off("live:request-offer", onRequestOffer);
      socket.off("webrtc:offer", onWebrtcOffer);
      socket.off("webrtc:answer", onWebrtcAnswer);
      socket.off("webrtc:ice-candidate", onIceCandidate);
      socket.off("live:chat-message", onChatMessage);
      socket.off("live:hand-update", onHandUpdate);
      socket.off("live:kicked", onKicked);

      hostPeersRef.current.forEach(pc => {
        try { pc.close(); } catch {}
      });
      hostPeersRef.current.clear();
      if (studentPeerRef.current) {
        try { studentPeerRef.current.close(); } catch {}
        studentPeerRef.current = null;
      }
    };
  }, [roomId]);

  const replaceHostVideoTrack = async (newVideoTrack) => {
    for (const pc of hostPeersRef.current.values()) {
      const videoSender = pc.getSenders().find(s => s.track && s.track.kind === "video");
      if (videoSender) {
        await videoSender.replaceTrack(newVideoTrack).catch(() => {});
      }
    }
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => { track.enabled = !micOn; });
    }
    setMicOn(!micOn);
    showToast(micOn ? "Microphone Muted" : "Microphone Enabled", "info");
  };

  const toggleCam = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => { track.enabled = !camOn; });
    }
    setCamOn(!camOn);
    showToast(camOn ? "Camera Turned Off" : "Camera Turned On", "info");
  };

  const toggleScreenShare = async () => {
    if (!isHost) return;
    if (isScreenSharing) {
      if (displayStreamRef.current) {
        displayStreamRef.current.getTracks().forEach(t => t.stop());
        displayStreamRef.current = null;
      }
      activeStreamRef.current = localStreamRef.current;
      if (localStreamRef.current && videoRef.current) {
        videoRef.current.srcObject = localStreamRef.current;
        const camTrack = localStreamRef.current.getVideoTracks()[0];
        if (camTrack) await replaceHostVideoTrack(camTrack);
      }
      setIsScreenSharing(false);
      showToast("Screen sharing stopped.");
    } else {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
          const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          displayStreamRef.current = displayStream;
          activeStreamRef.current = displayStream;
          if (videoRef.current) {
            videoRef.current.srcObject = displayStream;
          }
          setIsScreenSharing(true);

          const screenTrack = displayStream.getVideoTracks()[0];
          if (screenTrack) {
            if (hostPeersRef.current.size > 0) {
              const hasVideoSender = Array.from(hostPeersRef.current.values()).some(pc =>
                pc.getSenders().some(s => s.track?.kind === "video")
              );
              if (hasVideoSender) {
                await replaceHostVideoTrack(screenTrack);
              } else {
                for (const studentSocketId of hostPeersRef.current.keys()) {
                  await createHostOfferForStudent(studentSocketId);
                }
              }
            }
          }

          if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive") {
            startAutoRecording(displayStream);
          }

          showToast("Screen sharing live to all students!", "success");
          screenTrack.onended = () => {
            setIsScreenSharing(false);
            displayStreamRef.current = null;
            activeStreamRef.current = localStreamRef.current;
            if (localStreamRef.current && videoRef.current) {
              videoRef.current.srcObject = localStreamRef.current;
              const camTrack = localStreamRef.current.getVideoTracks()[0];
              if (camTrack) replaceHostVideoTrack(camTrack);
            }
          };
        } else {
          showToast("Screen sharing is not supported in this browser.", "info");
        }
      } catch {
        showToast("Screen share cancelled.", "info");
      }
    }
  };

  const toggleRaiseHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    socketRef.current?.emit("live:raise-hand", { roomId, raised: next });
    showToast(next ? "✋ Hand raised! Teacher has been notified." : "Hand lowered.", next ? "success" : "info");
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      videoBoxRef.current?.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const sendChat = (e) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;
    socketRef.current?.emit("live:chat-send", {
      roomId,
      text: inputMsg.trim(),
      sender: user?.name || (isHost ? "Teacher" : "Student"),
      role,
      userId: user?.id
    });
    setInputMsg("");
  };

  const sendQuickChip = (chip) => {
    socketRef.current?.emit("live:chat-send", {
      roomId,
      text: chip,
      sender: user?.name || (isHost ? "Teacher" : "Student"),
      role,
      userId: user?.id
    });
  };

  const inviteStudent = (student) => {
    socketRef.current?.emit("live:invite-student", {
      roomId,
      studentId: student.id,
      studentEmail: student.email,
      studentName: student.name,
      sessionTitle: session.title,
      teacherName: user?.name || getTeacherName(session.teacher)
    });
    setInvitedIds(prev => ({ ...prev, [student.id]: true }));
    showToast(`📩 Live class invite sent to ${student.name}!`);
  };

  const copyClassLink = () => {
    const url = `${window.location.origin}/live?join=${roomId}`;
    navigator.clipboard?.writeText(url);
    showToast("🔗 Class join link copied! Send it to any student.");
  };

  const saveFinalRecording = (blob) => {
    if (recordingFinalizedRef.current) return;
    recordingFinalizedRef.current = true;

    if (!isHost && session.broadcastType !== "youtube" && (!blob || blob.size === 0)) {
      return;
    }

    const secs = recordingSecondsRef.current;
    const durationLabel = secs >= 60
      ? `${Math.max(1, Math.round(secs / 60))} min`
      : `${Math.max(1, secs)} sec`;

    const finishWithUrl = (videoUrl) => {
      if (typeof onSaveRecording === "function") {
        onSaveRecording({
          session,
          videoUrl,
          duration: durationLabel,
          recordedSeconds: secs
        });
      }
    };

    if (session.broadcastType === "youtube" && session.streamUrl) {
      finishWithUrl(session.streamUrl);
      return;
    }

    if (blob && blob.size > 0) {
      if (blob.size <= 2.5 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onloadend = () => {
          finishWithUrl(typeof reader.result === "string" ? reader.result : URL.createObjectURL(blob));
        };
        reader.onerror = () => finishWithUrl(URL.createObjectURL(blob));
        reader.readAsDataURL(blob);
      } else {
        finishWithUrl(URL.createObjectURL(blob));
      }
      return;
    }

    finishWithUrl("");
  };

  const handleClose = () => {
    const recorder = mediaRecorderRef.current;
    const stopAllStreams = () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (displayStreamRef.current) {
        displayStreamRef.current.getTracks().forEach(track => track.stop());
        displayStreamRef.current = null;
      }
    };

    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: recordingMimeRef.current || "video/webm" });
        saveFinalRecording(blob);
        stopAllStreams();
      };
      try {
        recorder.stop();
      } catch {
        saveFinalRecording(null);
        stopAllStreams();
      }
      onClose();
      return;
    }

    if (recordedChunksRef.current.length > 0) {
      const blob = new Blob(recordedChunksRef.current, { type: recordingMimeRef.current || "video/webm" });
      saveFinalRecording(blob);
    } else {
      saveFinalRecording(null);
    }
    stopAllStreams();
    onClose();
  };

  const studentParticipants = participants.filter(p => !p.isHost);
  const activeCount = participants.length || 1;

  return (
    <Modal onClose={handleClose} size="xl" className="live-room-modal-container">
      <div className="live-room-title-bar">
        <div className="live-room-title-left">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span className="live-badge-pulsing"><span className="live-badge-dot"></span> LIVE CLASSROOM</span>
            <h2>{session.title}</h2>
          </div>
          <div className="live-room-meta">
            <span>Faculty: <b>{getTeacherName(session.teacher)}</b></span>
            <span>·</span>
            <span>🎓 <b>{studentParticipants.length}</b> {studentParticipants.length === 1 ? "Student" : "Students"} Added / Joined</span>
            <span>·</span>
            <span>{isHost ? "🎙️ You are Teaching (Host)" : isHostActive ? "📺 Watching Teacher Live" : "⏳ Waiting for Teacher stream"}</span>
          </div>
        </div>
        <button type="button" className="btn small secondary" onClick={copyClassLink}>
          <Share2 size={14}/> Copy Class Link
        </button>
      </div>

      {handRaised && !isHost && (
        <div className="live-hand-banner">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Hand size={18}/>
            <span>Your hand is raised! The teacher has been notified.</span>
          </div>
          <button
            type="button"
            className="btn small secondary"
            onClick={toggleRaiseHand}
            style={{ padding: "4px 10px", fontSize: "11px" }}
          >
            Lower Hand
          </button>
        </div>
      )}

      <div className="live-room-grid">
        <div className="live-room-stage">
          <div ref={videoBoxRef} className="live-video-box">
            <div className="live-video-overlay-top">
              <span className="live-video-pill">
                <span className="live-badge-dot"></span> LIVE NOW
              </span>
              {isHost && (
                <span className="live-rec-pill" title="Live session is automatically recording to Recorded Lectures">
                  <span className="live-rec-dot"></span>
                  {isRecording ? `REC ${formatRecTime(recordingSeconds)}` : `AUTO SAVE ${formatRecTime(recordingSeconds)}`}
                </span>
              )}
              <span className="live-video-pill">
                👥 {studentParticipants.length} Students Joined
              </span>
            </div>

            {session.broadcastType === "youtube" && session.streamUrl ? (
              <div style={{ width: "100%", height: "100%" }}>
                <iframe
                  src={getYouTubeEmbedUrl(session.streamUrl)}
                  title="Live Stream"
                  style={{ width: "100%", height: "100%", border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : isHost ? (
              <div style={{ width: "100%", height: "100%", position: "relative", display: "grid", placeItems: "center", background: "#0f172a" }}>
                <video
                  ref={videoRef}
                  className="live-cam-video"
                  autoPlay
                  playsInline
                  muted
                  style={{ display: camOn && (mediaStream || isScreenSharing) ? "block" : "none", width: "100%", height: "100%", objectFit: "cover" }}
                />
                {(!camOn || (!mediaStream && !isScreenSharing)) && (
                  <div className="live-cam-muted-overlay" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "28px", textAlign: "center" }}>
                    <div className="live-cam-avatar-pulse" style={{ width: "80px", height: "80px", borderRadius: "50%", background: "linear-gradient(135deg, #7c3aed, #4f46e5)", display: "grid", placeItems: "center", margin: "0 auto 14px", boxShadow: "0 0 25px rgba(124, 58, 237, 0.5)" }}>
                      <Video size={36} color="#fff" />
                    </div>
                    <h3 style={{ color: "#fff", fontSize: "19px", fontWeight: 700, margin: "0 0 6px" }}>
                      {session.title}
                    </h3>
                    <p style={{ color: "#94a3b8", fontSize: "13px", maxWidth: "420px", margin: "0 auto 16px" }}>
                      {studentParticipants.length} students connected. Turn on Camera or Share Screen to teach live.
                    </p>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
                      <button type="button" className="btn small primary" onClick={toggleCam}>
                        <Video size={14}/> {camOn ? "Enable Camera" : "Turn Camera On"}
                      </button>
                      <button type="button" className="btn small secondary" onClick={toggleScreenShare}>
                        <Monitor size={14}/> Share Screen / Slides
                      </button>
                    </div>
                  </div>
                )}
                {cameraNotice && camOn && (
                  <div style={{ position: "absolute", bottom: "16px", left: "12px", right: "12px", background: "rgba(0,0,0,0.8)", color: "#fff", padding: "8px 14px", borderRadius: "10px", fontSize: "11px", textAlign: "center", border: "1px solid rgba(255,255,255,0.15)" }}>
                    {cameraNotice}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ width: "100%", height: "100%", position: "relative", display: "grid", placeItems: "center", background: "#0f172a" }}>
                <video
                  ref={remoteVideoRef}
                  className="live-cam-video"
                  autoPlay
                  playsInline
                  muted={remoteMuted}
                  style={{ display: remoteStream ? "block" : "none", width: "100%", height: "100%", objectFit: "cover" }}
                />
                {remoteStream && remoteMuted && (
                  <button
                    type="button"
                    className="btn small primary"
                    style={{ position: "absolute", bottom: "16px", right: "16px", zIndex: 10 }}
                    onClick={() => {
                      setRemoteMuted(false);
                      if (remoteVideoRef.current) {
                        remoteVideoRef.current.muted = false;
                        remoteVideoRef.current.play().catch(() => {});
                      }
                    }}
                  >
                    <Volume2 size={14}/> Tap to Unmute Teacher Audio
                  </button>
                )}
                {!remoteStream && (
                  <div className="live-cam-muted-overlay" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "28px", textAlign: "center" }}>
                    <div className="live-cam-avatar-pulse" style={{ width: "80px", height: "80px", borderRadius: "50%", background: "linear-gradient(135deg, #7c3aed, #4f46e5)", display: "grid", placeItems: "center", margin: "0 auto 14px", boxShadow: "0 0 25px rgba(124, 58, 237, 0.5)" }}>
                      <Video size={36} color="#fff" />
                    </div>
                    <h3 style={{ color: "#fff", fontSize: "19px", fontWeight: 700, margin: "0 0 6px" }}>
                      {session.title}
                    </h3>
                    <p style={{ color: "#94a3b8", fontSize: "13px", maxWidth: "420px", margin: "0 auto" }}>
                      {isHostActive
                        ? "Connected to Teacher! Waiting for Teacher's video/screen stream..."
                        : "You have joined the classroom. Waiting for Teacher to start broadcasting..."}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="live-controls-dock">
            {isHost && (
              <>
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`live-opt-btn ${micOn ? "opt-active" : "opt-muted"}`}
                >
                  <span className="live-opt-icon">{micOn ? <Mic size={18}/> : <MicOff size={18}/>}</span>
                  <span className="live-opt-label">{micOn ? "Mic On" : "Muted"}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleCam}
                  className={`live-opt-btn ${camOn ? "opt-active" : "opt-muted"}`}
                >
                  <span className="live-opt-icon">{camOn ? <Video size={18}/> : <VideoOff size={18}/>}</span>
                  <span className="live-opt-label">{camOn ? "Camera On" : "Cam Off"}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleScreenShare}
                  className={`live-opt-btn ${isScreenSharing ? "opt-screen-active" : ""}`}
                >
                  <span className="live-opt-icon"><Monitor size={18}/></span>
                  <span className="live-opt-label">{isScreenSharing ? "Sharing" : "Screen Share"}</span>
                </button>
              </>
            )}

            {!isHost && (
              <button
                type="button"
                onClick={toggleRaiseHand}
                className={`live-opt-btn ${handRaised ? "opt-hand-active" : ""}`}
              >
                <span className="live-opt-icon"><Hand size={18}/></span>
                <span className="live-opt-label">{handRaised ? "Hand Raised ✋" : "Raise Hand"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className="live-opt-btn"
            >
              <span className="live-opt-icon">{isFullscreen ? <Minimize size={18}/> : <Maximize size={18}/>}</span>
              <span className="live-opt-label">{isFullscreen ? "Exit" : "Expand"}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="live-opt-btn opt-leave"
            >
              <span className="live-opt-icon"><PhoneOff size={18}/></span>
              <span className="live-opt-label">{isHost ? "End & Save Class" : "Leave Room"}</span>
            </button>
          </div>
        </div>

        {/* Right Sidebar: Students Roster + Real-Time Chat */}
        <div className="live-chat-panel">
          <div className="live-sidebar-tabs">
            <button
              type="button"
              className={`live-sidebar-tab ${rightTab === "students" ? "active" : ""}`}
              onClick={() => setRightTab("students")}
            >
              <Users size={14}/> Students ({studentParticipants.length})
            </button>
            <button
              type="button"
              className={`live-sidebar-tab ${rightTab === "chat" ? "active" : ""}`}
              onClick={() => setRightTab("chat")}
            >
              <MessageCircle size={14}/> Live Chat
            </button>
          </div>

          {rightTab === "students" ? (
            <div className="live-students-panel">
              <div className="live-students-section-head">
                <span>Joined Right Now ({activeCount})</span>
                <span className="live-active-pill">● Live</span>
              </div>

              <div className="live-students-list">
                {participants.length === 0 ? (
                  <p className="live-students-empty">Connecting to classroom...</p>
                ) : (
                  participants.map(p => (
                    <div key={p.socketId} className="live-student-row">
                      <div className="live-student-avatar">
                        {(p.name || "S")[0].toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="live-student-name">
                          <b>{p.name}</b>
                          {p.isHost && <span className="live-faculty-badge">Teacher</span>}
                          {!p.isHost && <span className="live-student-badge">Added ✓</span>}
                          {p.handRaised && <span className="live-hand-pill">✋</span>}
                        </div>
                        <small className="live-student-meta">{p.email || p.role}</small>
                      </div>
                      {isHost && !p.isHost && (
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: "28px", height: "28px" }}
                          title={`Remove ${p.name}`}
                          onClick={() => socketRef.current?.emit("live:remove-student", { roomId, targetSocketId: p.socketId })}
                        >
                          <X size={13}/>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              {isHost && (
                <div className="live-invite-box">
                  <div className="live-students-section-head">
                    <span>Add / Invite Platform Students</span>
                    <button
                      type="button"
                      className="btn small primary"
                      style={{ padding: "4px 9px", fontSize: "11px" }}
                      onClick={() => inviteStudent({ id: "all", name: "All Students" })}
                    >
                      <UserPlus size={12}/> Notify All
                    </button>
                  </div>
                  <div className="live-invite-list">
                    {registeredStudents.length === 0 ? (
                      <p className="live-students-empty">
                        Any student who logs into the website sees this Live Class automatically, or share the Class Link above.
                      </p>
                    ) : (
                      registeredStudents.map(st => {
                        const alreadyInRoom = studentParticipants.some(
                          p => String(p.id) === String(st.id) || (p.email && p.email === st.email)
                        );
                        return (
                          <div key={st.id} className="live-student-row">
                            <div className="live-student-avatar subtle">
                              {(st.name || "S")[0].toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <b style={{ fontSize: "12px", display: "block" }}>{st.name}</b>
                              <small className="live-student-meta">{st.email}</small>
                            </div>
                            {alreadyInRoom ? (
                              <span className="live-student-badge">Joined ✓</span>
                            ) : (
                              <button
                                type="button"
                                className="btn small secondary"
                                style={{ padding: "4px 10px", fontSize: "11px" }}
                                onClick={() => inviteStudent(st)}
                                disabled={invitedIds[st.id]}
                              >
                                {invitedIds[st.id] ? "Invited ✓" : "+ Add"}
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="live-chat-panel-msgs">
                {chatMsgs.map((m, i) => (
                  <div
                    key={m.id || i}
                    className={`live-chat-bubble ${m.isMine ? "mine" : ""} ${m.isSystem ? "system" : ""} ${m.isInstructor ? "instructor" : ""}`}
                  >
                    {!m.isSystem && (
                      <div className="live-chat-author">
                        <span className="live-author-name">{m.sender}</span>
                        {m.isInstructor && <span className="live-faculty-badge">✓ Faculty</span>}
                      </div>
                    )}
                    <div className="live-chat-text">{m.text}</div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <div className="live-chat-quick-chips">
                {["✋ Have a Doubt", "👍 Clear sir!", "🔁 Please repeat", "❓ Explain step"].map(chip => (
                  <button
                    key={chip}
                    type="button"
                    className="live-quick-chip"
                    onClick={() => sendQuickChip(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form onSubmit={sendChat} className="live-chat-panel-input">
                <input
                  placeholder={isHost ? "Message your students..." : "Ask teacher a question..."}
                  value={inputMsg}
                  onChange={e => setInputMsg(e.target.value)}
                />
                <button className="live-chat-send-btn" type="submit" disabled={!inputMsg.trim()} title="Send Question">
                  <Send size={15}/>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
export default LiveRoomModal;
