import { prisma } from "../config/db.js";

/**
 * Fetch announcements and notifications for the authenticated user.
 */
export async function getNotifications(req, res) {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.auth.id },
    orderBy: { createdAt: "desc" }
  });
  res.json(notifications);
}
