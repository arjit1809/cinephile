import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, users } from "@workspace/db";
import { signToken } from "../lib/authJwt";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env["NODE_ENV"] === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/",
};

/** POST /api/auth/register */
router.post("/auth/register", async (req, res): Promise<void> => {
  const { email, password, displayName } = req.body as {
    email?: string;
    password?: string;
    displayName?: string;
  };

  if (!email || !password || !displayName) {
    res.status(400).json({ error: "Email, password, and display name are required" });
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Invalid email address" });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  try {
    // Check if email already taken
    const [existing] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [user] = await db
      .insert(users)
      .values({ email: email.toLowerCase(), passwordHash, displayName })
      .returning({ id: users.id, email: users.email, displayName: users.displayName });

    const token = signToken({ userId: user.id, email: user.email });
    res.cookie("token", token, COOKIE_OPTIONS);

    res.status(201).json({
      user: { id: user.id, email: user.email, displayName: user.displayName },
    });
  } catch (err) {
    req.log.error({ err }, "Registration failed");
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

/** POST /api/auth/login */
router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));

    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email });
    res.cookie("token", token, COOKIE_OPTIONS);

    res.json({
      user: { id: user.id, email: user.email, displayName: user.displayName },
    });
  } catch (err) {
    req.log.error({ err }, "Login failed");
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

/** POST /api/auth/logout */
router.post("/auth/logout", (_req, res): void => {
  res.clearCookie("token", { path: "/" });
  res.json({ success: true });
});

/** GET /api/auth/me — returns current user if session is valid */
router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  try {
    const [user] = await db
      .select({ id: users.id, email: users.email, displayName: users.displayName })
      .from(users)
      .where(eq(users.id, req.userId!));

    if (!user) {
      res.clearCookie("token", { path: "/" });
      res.status(401).json({ error: "User not found" });
      return;
    }

    res.json({ user });
  } catch (err) {
    req.log.error({ err }, "Get current user failed");
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

export default router;
