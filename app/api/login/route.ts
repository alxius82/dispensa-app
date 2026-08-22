import { pool } from "@/lib/db";
import { creaSessione } from "@/lib/session";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const formData = await request.formData();

  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();

  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return new Response("Email e password obbligatorie.", {
      status: 400,
    });
  }

  const result = await pool.query(
    `
    SELECT
      utente_id,
      nome,
      email,
      ruolo,
      attivo,
      password_hash
    FROM dispensa.utenti
    WHERE LOWER(email) = $1
    LIMIT 1
    `,
    [email]
  );

  if (result.rows.length === 0) {
    return new Response("Credenziali non valide.", {
      status: 401,
    });
  }

  const utente = result.rows[0];

  if (!utente.attivo) {
    return new Response("Utente non attivo.", {
      status: 403,
    });
  }

  const passwordCorretta = await bcrypt.compare(
    password,
    utente.password_hash
  );

  if (!passwordCorretta) {
    return new Response("Credenziali non valide.", {
      status: 401,
    });
  }

  await creaSessione({
    utente_id: Number(utente.utente_id),
    nome: utente.nome,
    email: utente.email,
    ruolo: utente.ruolo,
  });

  return NextResponse.redirect(
    new URL("/", request.url)
  );
}