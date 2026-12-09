import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "EDITOR" | "REVIEWER";
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const JWT_SECRET = (() => {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (process.env.NODE_ENV === "production" && !envSecret) {
    throw new Error(
      "FATAL: JWT_SECRET environment variable must be set in production."
    );
  }
  return envSecret || "psa-cms-dev-jwt-secret-change-in-production";
})();

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });
}

export function hasValidAdminAuth(req: {
  headers?: { authorization?: string | string[] };
}): AuthUser | null {
  const rawHeader = req.headers?.authorization;
  const header = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as Partial<AuthUser> & {
      scope?: string;
    };
    if (decoded.scope === "preview") return null;
    if (!decoded.id || !decoded.email || !decoded.role) return null;
    return {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name || "",
      role: decoded.role,
    };
  } catch {
    return null;
  }
}

export function signPreviewToken(slug: string): string {
  return jwt.sign({ scope: "preview", slug }, JWT_SECRET, { expiresIn: "24h" });
}

export function verifyPreviewToken(
  token: string | undefined | null,
  expectedSlug: string
): boolean {
  if (!token || !expectedSlug) return false;
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      scope?: string;
      slug?: string;
    };
    return decoded.scope === "preview" && decoded.slug === expectedSlug;
  } catch {
    return false;
  }
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser & {
      scope?: string;
    };
    if (decoded.scope === "preview") {
      res.status(401).json({ error: "Preview token cannot access admin APIs" });
      return;
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(...roles: Array<AuthUser["role"]>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Insufficient permissions for this action" });
      return;
    }
    next();
  };
}
