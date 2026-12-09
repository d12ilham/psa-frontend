import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  requireAuth,
  requireRole,
  signToken,
  type AuthenticatedRequest,
} from "../middleware/auth";

const router = Router();

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 15;
const failedLoginAttempts = new Map<
  string,
  { count: number; resetAt: number }
>();

function getLoginAttemptKey(ip: string | undefined, email: string): string {
  return `${ip || "unknown"}:${email.toLowerCase().trim()}`;
}

function recordFailedLogin(key: string): void {
  const now = Date.now();
  if (failedLoginAttempts.size > 500) {
    for (const [k, v] of failedLoginAttempts.entries()) {
      if (now >= v.resetAt) failedLoginAttempts.delete(k);
    }
  }
  const existing = failedLoginAttempts.get(key);
  if (!existing || now >= existing.resetAt) {
    failedLoginAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid email or password format" });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase().trim();
  const attemptKey = getLoginAttemptKey(req.ip, normalizedEmail);
  const attempt = failedLoginAttempts.get(attemptKey);
  if (
    attempt &&
    Date.now() < attempt.resetAt &&
    attempt.count >= RATE_LIMIT_MAX_ATTEMPTS
  ) {
    res.status(429).json({
      error: "Too many failed login attempts. Please try again in 15 minutes.",
    });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    recordFailedLogin(attemptKey);
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    recordFailedLogin(attemptKey);
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  failedLoginAttempts.delete(attemptKey);

  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as "SUPER_ADMIN" | "EDITOR" | "REVIEWER",
  };

  const token = signToken(payload);
  res.json({ token, user: payload });
});

router.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(4),
  newPassword: z.string().min(8),
});

router.put(
  "/password",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Password must be at least 8 characters long",
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const valid = await bcrypt.compare(
      parsed.data.currentPassword,
      user.passwordHash
    );
    if (!valid) {
      res.status(401).json({ error: "Current password is incorrect" });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ updated: true });
  }
);

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "REVIEWER"]),
});

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "REVIEWER"]).optional(),
  password: z.string().min(8).optional(),
});

router.get(
  "/users",
  requireAuth,
  requireRole("SUPER_ADMIN"),
  async (_req, res) => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    res.json(users);
  }
);

router.post(
  "/users",
  requireAuth,
  requireRole("SUPER_ADMIN"),
  async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: "A user with that email already exists" });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const created = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name.trim(),
        passwordHash,
        role: parsed.data.role,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    res.status(201).json(created);
  }
);

router.put(
  "/users/:id",
  requireAuth,
  requireRole("SUPER_ADMIN"),
  async (req: AuthenticatedRequest, res) => {
    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (
      req.params.id === req.user!.id &&
      parsed.data.role &&
      parsed.data.role !== "SUPER_ADMIN"
    ) {
      res.status(400).json({
        error: "You cannot demote your own Super Admin account",
      });
      return;
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name.trim();
    if (parsed.data.role !== undefined) data.role = parsed.data.role;
    if (parsed.data.password !== undefined) {
      data.passwordHash = await bcrypt.hash(parsed.data.password, 10);
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    res.json(updated);
  }
);

router.delete(
  "/users/:id",
  requireAuth,
  requireRole("SUPER_ADMIN"),
  async (req: AuthenticatedRequest, res) => {
    if (req.params.id === req.user!.id) {
      res.status(400).json({ error: "You cannot delete your own account" });
      return;
    }

    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ deleted: true, id: req.params.id });
  }
);

export default router;
