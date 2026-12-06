import { prisma } from "../config/db.js";
import { broadcastLiveClassAnnouncement, getLiveRoomStats } from "../socket/liveSocket.js";

/**
 * Fetch all scheduled and active live classes.
 */
export async function getLiveClasses(req, res) {
  const classes = await prisma.liveClass.findMany({
    include: {
      teacher: { select: { id: true, name: true, email: true } }
    },
    orderBy: { startAt: "desc" }
  });
  const roomStats = getLiveRoomStats();
  const enriched = classes.map((c) => {
    const stat = roomStats[String(c.id)];
    return {
      ...c,
      activeStudents: stat?.activeCount || 0,
      isHostActive: stat?.isHostActive || false
    };
  });
  res.json(enriched);
}

/**
 * List all registered students so Teacher / Admin can view or invite them to a live class.
 */
export async function getLiveStudents(req, res) {
  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    select: {
      id: true,
      name: true,
      email: true,
      className: true,
      board: true
    },
    orderBy: { createdAt: "desc" }
  });
  res.json(students);
}

/**
 * Schedule or immediately start a live classroom session (Teacher / Admin).
 */
export async function createLiveClass(req, res) {
  const { title, startAt, meetingUrl, isLiveNow, broadcastType } = req.body;
  if (!title) {
    return res.status(400).json({ message: "Live class title is required" });
  }

  const item = await prisma.liveClass.create({
    data: {
      title,
      teacherId: req.auth.id,
      startAt: startAt ? new Date(startAt) : new Date(),
      meetingUrl: meetingUrl || ""
    },
    include: {
      teacher: { select: { id: true, name: true, email: true } }
    }
  });

  const payload = {
    ...item,
    isLiveNow: isLiveNow !== false,
    broadcastType: broadcastType || "webcam"
  };

  // Notify all connected students in real time
  broadcastLiveClassAnnouncement(payload);

  res.status(201).json(payload);
}

/**
 * Delete a scheduled or completed live class (Teacher / Admin).
 */
export async function deleteLiveClass(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid live class ID" });
  }
  await prisma.liveClass.delete({ where: { id } }).catch(() => null);
  res.json({ success: true });
}

/**
 * Fetch chat comments for a live class.
 */
export async function getLiveComments(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.json([]);
  }
  const comments = await prisma.liveComment.findMany({
    where: { liveClassId: id },
    include: { user: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: "asc" },
    take: 100
  });
  res.json(comments);
}
