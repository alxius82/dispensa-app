import { pool } from "@/lib/db";
import { leggiSessione } from "@/lib/session";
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

  if (utenteId === admin.utente_id) {
    return new Response(
      "Non puoi disattivare il tuo stesso account.",
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const attivo = String(formData.get("attivo")) === "true";

  const result = await pool.query(
    `
    UPDATE dispensa.utenti
    SET
      attivo = $1,
      aggiornato_il = NOW()
    WHERE utente_id = $2
    RETURNING utente_id
    `,
    [attivo, utenteId]
  );

  if (result.rows.length === 0) {
    return new Response("Utente non trovato", {
      status: 404,
    });
  }

  return NextResponse.redirect(
    new URL(`/utenti/${utenteId}`, request.url)
  );
}