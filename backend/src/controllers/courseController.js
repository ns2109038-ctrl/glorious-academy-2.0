import { prisma } from "../config/db.js";

/**
 * Fetch all available courses with chapters, lectures, pdfs, and quizzes.
 */
export async function getCourses(req, res) {
  const courses = await prisma.course.findMany({
    include: {
      teacher: { select: { name: true } },
      chapters: {
        include: {
          lectures: true,
          pdfs: true,
          quizzes: true
        }
      }
    }
  });
  res.json(courses);
}

/**
 * Create a new course (Faculty / Admin).
 */
export async function createCourse(req, res) {
  const { title, subject, board, description, price, isPremium } = req.body;
  if (!title) {
    return res.status(400).json({ message: "Course title is required" });
  }

  const course = await prisma.course.create({
    data: {
      title,
      subject: subject || "General",
      board: board || "CBSE",
      description: description || "",
      price: Math.max(0, Number(price) || 0),
      isPremium: Number(price) > 0 || Boolean(isPremium),
      teacherId: req.auth.id
    }
  });
  res.status(201).json(course);
}

/**
 * Update course details / custom price (Faculty owner / Admin).
 */
export async function updateCourse(req, res) {
  const id = Number(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Valid course ID required" });
  }

  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ message: "Course not found" });
  }
  if (req.auth.role !== "ADMIN" && existing.teacherId !== req.auth.id) {
    return res.status(403).json({ message: "Forbidden: only the course owner or an admin can update this course" });
  }

  const nextPrice = req.body.price !== undefined ? Math.max(0, Number(req.body.price) || 0) : existing.price;
  const updated = await prisma.course.update({
    where: { id },
    data: {
      title: req.body.title !== undefined ? String(req.body.title).trim() || existing.title : existing.title,
      price: nextPrice,
      isPremium: nextPrice > 0
    }
  });

  res.json(updated);
}

/**
 * Delete a course and clean up related resources.
 */
export async function deleteCourse(req, res) {
  const id = Number(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Valid course ID required" });
  }

  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) {
    return res.status(404).json({ message: "Course not found" });
  }
  if (req.auth.role !== "ADMIN" && course.teacherId !== req.auth.id) {
    return res.status(403).json({ message: "Forbidden: only the course owner or an admin can delete this course" });
  }

  await prisma.enrollment.deleteMany({ where: { courseId: id } }).catch(() => {});
  const chapters = await prisma.chapter.findMany({ where: { courseId: id }, select: { id: true } });
  const chapterIds = chapters.map(c => c.id);

  if (chapterIds.length > 0) {
    await prisma.lecture.deleteMany({ where: { chapterId: { in: chapterIds } } }).catch(() => {});
    await prisma.pdfNote.deleteMany({ where: { chapterId: { in: chapterIds } } }).catch(() => {});
    await prisma.quiz.deleteMany({ where: { chapterId: { in: chapterIds } } }).catch(() => {});
    await prisma.chapter.deleteMany({ where: { courseId: id } }).catch(() => {});
  }

  await prisma.course.delete({ where: { id } }).catch(() => {});
  res.json({ success: true, id });
}
