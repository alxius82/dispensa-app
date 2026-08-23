import { pool } from "@/lib/db";
import { leggiSessione } from "@/lib/session";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;
  const utenteId = Number(id);

  if (!utenteId) {
    return new Response("Utente non valido", {
      status: 400,
    });
  }

  const formData = await request.formData();

  const password = String(formData.get("password") || "");
  const conferma = String(formData.get("conferma") || "");

  if (password.length < 8) {
    return new Response(
      "La password deve avere almeno 8 caratteri.",
      { status: 400 }
    );
  }

  if (password !== conferma) {
    return new Response(
      "Le password non coincidono.",
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `
    UPDATE dispensa.utenti
    SET
      password_hash = $1,
      aggiornato_il = NOW()
    WHERE utente_id = $2
    RETURNING utente_id
    `,
    [passwordHash, utenteId]
  );

  if (result.rows.length === 0) {
    return new Response("Utente non trovato", {
      status: 404,
    });
  }

  return new Response(null, {
  status: 303,
  headers: {
    Location: `/utenti/${utenteId}`,
  },
});
}