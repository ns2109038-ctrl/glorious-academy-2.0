import { prisma } from "../config/db.js";

/**
 * Fetch system stats & academy analytics for Admin Dashboard.
 */
export async function getStats(req, res) {
  const [students, teachers, courses, payments, subs] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "TEACHER" } }),
    prisma.course.count(),
    prisma.payment.aggregate({ where: { status: "SUCCESS" }, _sum: { amount: true } }),
    prisma.subscription.count({ where: { status: "ACTIVE" } })
  ]);

  res.json({
    students,
    teachers,
    courses,
    revenue: payments._sum.amount || 0,
    subscriptions: subs
  });
}
