import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual
} from "node:crypto";
import { promisify } from "node:util";
import { readJson, writeJson } from "@/lib/storage";

const scrypt = promisify(scryptCallback);
const ADMIN_PATH = "mail-console/private/admin.json";
const COOKIE_NAME = "sandesh_mail_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || "info@sandeshkadel.dev").toLowerCase();
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return "scrypt$16384$8$1$" + salt.toString("base64url") + "$" + Buffer.from(derived).toString("base64url");
}

export async function verifyPassword(password, encoded) {
  try {
    const parts = String(encoded || "").split("$");
    if (parts.length !== 6 || parts[0] !== "scrypt") return false;
    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (N !== 16384 || r !== 8 || p !== 1) return false;

    const salt = Buffer.from(parts[4], "base64url");
    const expected = Buffer.from(parts[5], "base64url");
    const actual = Buffer.from(await scrypt(password, salt, expected.length, { N, r, p, maxmem: 64 * 1024 * 1024 }));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function getAdminRecord() {
  const stored = await readJson(ADMIN_PATH);
  if (stored?.passwordHash) return stored;

  const initialHash = process.env.INITIAL_ADMIN_PASSWORD_HASH;
  if (!initialHash) return null;

  return {
    email: adminEmail(),
    passwordHash: initialHash,
    createdAt: new Date().toISOString(),
    initialized: false
  };
}

export async function verifyAdminLogin(email, password) {
  if (!email || email.toLowerCase() !== adminEmail() || !password) return false;

  const record = await getAdminRecord();
  if (!record?.passwordHash) return false;

  const valid = await verifyPassword(password, record.passwordHash);
  if (!valid) return false;

  if (record.initialized === false) {
    await writeJson(ADMIN_PATH, {
      email: adminEmail(),
      passwordHash: record.passwordHash,
      createdAt: record.createdAt,
      updatedAt: new Date().toISOString(),
      initialized: true
    });
  }

  return true;
}

function sessionSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET is missing or too short.");
  return value;
}

export function createSessionToken(email) {
  const payload = Buffer.from(JSON.stringify({
    sub: email.toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  })).toString("base64url");
  const signature = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return payload + "." + signature;
}

export function readSessionToken(token) {
  try {
    if (!token || typeof token !== "string") return null;
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;
    const expected = createHmac("sha256", sessionSecret()).update(payload).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!session.sub || session.sub !== adminEmail() || session.exp < Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  const entry = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(COOKIE_NAME + "="));
  if (!entry) return null;
  return readSessionToken(decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)));
}

export function setSessionCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0
  });
}

export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return process.env.NODE_ENV !== "production";
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function changeAdminPassword(currentPassword, newPassword) {
  const record = await getAdminRecord();
  if (!record?.passwordHash || !(await verifyPassword(currentPassword, record.passwordHash))) {
    return false;
  }

  await writeJson(ADMIN_PATH, {
    email: adminEmail(),
    passwordHash: await hashPassword(newPassword),
    createdAt: record.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    initialized: true
  });
  return true;
}
