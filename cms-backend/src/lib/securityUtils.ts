import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
]);

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  if (!ip) return true;

  if (net.isIPv4(ip)) {
    return isPrivateOrReservedIpv4(ip);
  }

  if (net.isIPv6(ip)) {
    const zoneIdx = ip.indexOf("%");
    const clean = zoneIdx >= 0 ? ip.slice(0, zoneIdx) : ip;

    if (clean === "::" || clean === "::1") return true;
    if (clean.startsWith("::ffff:")) {
      const mapped = clean.slice("::ffff:".length);
      if (net.isIPv4(mapped)) {
        return isPrivateOrReservedIpv4(mapped);
      }
      return true;
    }
    if (clean.startsWith("fc") || clean.startsWith("fd")) return true; // ULA fc00::/7
    if (/^fe[89ab]/.test(clean)) return true; // link-local fe80::/10
    if (clean.startsWith("ff")) return true; // multicast ff00::/8
    return false;
  }

  return true;
}

/**
 * Validate that a URL is an external http/https endpoint and does not resolve
 * to loopback, link-local, metadata, or private network addresses (SSRF guard).
 */
export async function isSafeExternalUrl(rawUrl: string): Promise<boolean> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host) return false;
  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }

  if (net.isIP(host) !== 0) {
    return !isPrivateOrReservedIp(host);
  }

  try {
    const resolved = await dns.lookup(host, { all: true });
    if (!resolved || resolved.length === 0) return false;
    return resolved.every((entry) => !isPrivateOrReservedIp(entry.address));
  } catch {
    return false;
  }
}

/**
 * Strip active scripts, foreignObject blocks, inline event handlers, and
 * executable URI schemes from uploaded SVG buffers.
 */
export function sanitizeSvgBuffer(buf: Buffer): Buffer {
  let svg = buf.toString("utf8");

  // Remove <script>, <foreignObject>, <iframe>, <object>, <embed> elements
  svg = svg.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  svg = svg.replace(/<script\b[^>]*\/?>/gi, "");
  svg = svg.replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject\s*>/gi, "");
  svg = svg.replace(/<foreignObject\b[^>]*\/?>/gi, "");
  svg = svg.replace(/<(iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  svg = svg.replace(/<(iframe|object|embed)\b[^>]*\/?>/gi, "");

  // Remove inline event handlers (onload=, onclick=, onerror=, etc.)
  svg = svg.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Neutralize javascript: / vbscript: / data:text/html URIs in link/source attributes
  svg = svg.replace(
    /\b(href|xlink:href|src|action)\s*=\s*(["'])\s*(?:javascript:|vbscript:|data:text\/html)[^"']*\2/gi,
    '$1="#"'
  );

  return Buffer.from(svg, "utf8");
}

const SKIP_YEAR_REPLACE_KEYS = new Set([
  "id",
  "renderMode",
  "lgTemplate",
  "pageType",
  "targetPageType",
  "code",
  "slug",
]);

function shouldSkipYearString(str: string): boolean {
  const trimmed = str.trim();
  if (!trimmed) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^\/(uploads|images|reports)\//i.test(trimmed)) return true;
  return false;
}

/**
 * Deep-replace prose occurrences of `sourceYear` -> `targetYear` and
 * `(sourceYear + 1)` -> `(targetYear + 1)` in a single pass while skipping URLs
 * and structural identifier fields.
 */
export function replaceYearInContent<T>(
  value: T,
  sourceYear: number,
  targetYear: number
): T {
  if (
    !Number.isFinite(sourceYear) ||
    !Number.isFinite(targetYear) ||
    sourceYear === targetYear
  ) {
    return value;
  }

  const sourceNext = sourceYear + 1;
  const targetNext = targetYear + 1;
  const pattern = new RegExp(`\\b(${sourceYear}|${sourceNext})\\b`, "g");

  function walk(node: unknown, keyName?: string): unknown {
    if (keyName && SKIP_YEAR_REPLACE_KEYS.has(keyName)) {
      return node;
    }

    if (typeof node === "string") {
      if (shouldSkipYearString(node)) return node;
      return node.replace(pattern, (match) =>
        match === String(sourceYear) ? String(targetYear) : String(targetNext)
      );
    }

    if (Array.isArray(node)) {
      return node.map((item) => walk(item));
    }

    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        out[k] = walk(v, k);
      }
      return out;
    }

    return node;
  }

  return walk(value) as T;
}
