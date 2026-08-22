import crypto from "crypto";
import { cookies } from "next/headers";

export type SessionUser = {
  utente_id: number;
  nome: string;
  email: string;
  ruolo: string;
};

const COOKIE_NAME = "dispensa_session";

function getSecret() {
  const secret = process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error("SESSION_SECRET non configurato");
  }

  return secret;
}

function firma(payload: string) {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
}

export async function creaSessione(user: SessionUser) {
  const payload = Buffer.from(
    JSON.stringify(user)
  ).toString("base64url");

  const signature = firma(payload);
  const token = `${payload}.${signature}`;

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function leggiSessione(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const [payload, signature] = token.split(".");

  if (!payload || !signature) {
    return null;
  }

  const signatureAttesa = firma(payload);

  const firmaRicevuta = Buffer.from(signature);
  const firmaCorretta = Buffer.from(signatureAttesa);

  if (firmaRicevuta.length !== firmaCorretta.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(firmaRicevuta, firmaCorretta)) {
    return null;
  }

  try {
    const json = Buffer.from(payload, "base64url").toString("utf8");

    return JSON.parse(json) as SessionUser;
  } catch {
    return null;
  }
}

export async function eliminaSessione() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}