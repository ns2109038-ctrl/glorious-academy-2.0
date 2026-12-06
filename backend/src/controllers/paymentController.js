import Razorpay from "razorpay";
import { prisma } from "../config/db.js";
import { config } from "../config/env.js";
import { getPaymentSettings, updatePaymentSettings } from "../services/settingsService.js";

/**
 * Create a new payment order (Razorpay or Demo fallback).
 */
export async function createOrder(req, res) {
  const amount = Math.round(Number(req.body.amount || 499) * 100);

  if (!config.razorpayKeyId || !config.razorpayKeySecret) {
    return res.json({
      demo: true,
      orderId: `demo_order_${Date.now()}`,
      amount,
      currency: "INR",
      keyId: "demo"
    });
  }

  const razorpay = new Razorpay({
    key_id: config.razorpayKeyId,
    key_secret: config.razorpayKeySecret
  });

  const order = await razorpay.orders.create({
    amount,
    currency: "INR",
    receipt: `ga_${req.auth.id}_${Date.now()}`
  });

  await prisma.payment.create({
    data: {
      userId: req.auth.id,
      amount: amount / 100,
      provider: "razorpay",
      orderId: order.id
    }
  });

  res.json({
    demo: false,
    ...order,
    keyId: config.razorpayKeyId
  });
}

/**
 * Get active UPI payment configurations & QR metadata.
 */
export async function getSettings(req, res) {
  const settings = getPaymentSettings();
  res.json(settings);
}

/**
 * Update UPI payment settings (Admin only - persisted to disk).
 */
export async function updateSettings(req, res) {
  const updated = updatePaymentSettings(req.body);
  res.json({ success: true, settings: updated });
}

/**
 * Fetch payment transaction history (Admin sees all, students see their own).
 */
export async function getHistory(req, res) {
  const where = req.auth.role === "ADMIN" ? {} : { userId: req.auth.id };
  const history = await prisma.payment.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: {
        select: { id: true, name: true, email: true }
      }
    }
  });
  res.json(history);
}

/**
 * Confirm UPI or Gateway payment, record transaction, and issue subscription.
 * Note: Default expiry is set to 365 days (1 year) so plans don't expire prematurely!
 */
export async function confirmPayment(req, res) {
  const { orderId, paymentId, amount, plan, provider } = req.body;
  const safePlan = plan === "Pro" ? "Pro" : "Premium";
  const numAmount = Number(amount) || (safePlan === "Pro" ? 999 : 499);

  await prisma.payment.create({
    data: {
      userId: req.auth.id,
      amount: numAmount,
      provider: provider || "upi_qr",
      orderId: String(orderId || `order_${Date.now()}`),
      paymentId: String(paymentId || `pay_${Date.now()}`),
      status: "SUCCESS"
    }
  }).catch(async () => {
    if (orderId) {
      await prisma.payment.updateMany({
        where: { userId: req.auth.id, orderId: String(orderId) },
        data: { paymentId: String(paymentId), status: "SUCCESS" }
      }).catch(() => {});
    }
  });

  // Calculate subscription validity (default 365 days / 1 year)
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + config.subscriptionDays);

  const sub = await prisma.subscription.create({
    data: {
      userId: req.auth.id,
      plan: safePlan,
      expiresAt: expiry
    }
  });

  res.json({
    success: true,
    subscription: sub,
    validUntil: expiry.toISOString()
  });
}
