import { pool } from "@/lib/db";
import { leggiSessione } from "@/lib/session";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const admin = await leggiSessione();

  if (!admin) {
    return new Response("Non autorizzato", {
      status: 401,
    });
  }

  if (admin.ruolo !== "admin") {
    return new Response("Accesso negato", {
      status: 403,
    });
  }

  const formData = await request.formData();

  const nome = String(formData.get("nome") || "").trim();
  const cognome = String(formData.get("cognome") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const ruolo = String(formData.get("ruolo") || "utente");

  if (!nome || !email || password.length < 8) {
    return new Response(
      "Nome, email e password valida sono obbligatori.",
      { status: 400 }
    );
  }

  if (!["utente", "admin"].includes(ruolo)) {
    return new Response("Ruolo non valido.", {
      status: 400,
    });
  }

  const esistente = await pool.query(
    `
    SELECT utente_id
    FROM dispensa.utenti
    WHERE LOWER(email) = $1
    LIMIT 1
    `,
    [email]
  );

  if (esistente.rows.length > 0) {
    return new Response(
      "Esiste già un utente con questa email.",
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await pool.query(
    `
    INSERT INTO dispensa.utenti (
      nome,
      cognome,
      email,
      password_hash,
      ruolo,
      attivo
    )
    VALUES ($1, $2, $3, $4, $5, TRUE)
    `,
    [
      nome,
      cognome || null,
      email,
      passwordHash,
      ruolo,
    ]
  );

  return NextResponse.redirect(
    new URL("/utenti", request.url)
  );
}