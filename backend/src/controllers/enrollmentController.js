import { prisma } from "../config/db.js";

/**
 * Enroll student into a course.
 */
export async function enroll(req, res) {
  const courseId = Number(req.body.courseId);
  if (!courseId) {
    return res.status(400).json({ message: "Valid courseId is required" });
  }

  const enrollment = await prisma.enrollment.upsert({
    where: {
      userId_courseId: {
        userId: req.auth.id,
        courseId
      }
    },
    update: {},
    create: {
      userId: req.auth.id,
      courseId
    }
  });

  res.json(enrollment);
}

/**
 * Get student's academic progress, enrollments, and quiz results.
 */
export async function getMyProgress(req, res) {
  const [enrollments, progress, quizResults] = await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: req.auth.id },
      include: { course: true }
    }),
    prisma.progress.findMany({
      where: { userId: req.auth.id },
      include: { lecture: true }
    }),
    prisma.quizResult.findMany({
      where: { userId: req.auth.id },
      include: { quiz: true },
      orderBy: { createdAt: "desc" }
    })
  ]);

  res.json({ enrollments, progress, quizResults });
}

/**
 * Update lecture watch time or completion status.
 */
export async function updateProgress(req, res) {
  const { lectureId, watched, completed } = req.body;
  if (!lectureId) {
    return res.status(400).json({ message: "lectureId is required" });
  }

  const item = await prisma.progress.upsert({
    where: {
      userId_lectureId: {
        userId: req.auth.id,
        lectureId: Number(lectureId)
      }
    },
    update: {
      watched: Number(watched) || 0,
      completed: Boolean(completed)
    },
    create: {
      userId: req.auth.id,
      lectureId: Number(lectureId),
      watched: Number(watched) || 0,
      completed: Boolean(completed)
    }
  });

  res.json(item);
}
