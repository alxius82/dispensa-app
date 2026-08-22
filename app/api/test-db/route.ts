import { leggiSessione } from "@/lib/session";
import { pool } from "@/lib/db";

export async function GET() {
  const utente = await leggiSessione();

if (!utente) {
  return new Response("Non autorizzato", {
    status: 401,
  });
}
  try {
    const result = await pool.query(
      "SELECT COUNT(*) AS totale_prodotti FROM dispensa.prodotti"
    );

    return Response.json({
      ok: true,
      totale_prodotti: Number(result.rows[0].totale_prodotti),
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      {
        ok: false,
        errore: "Connessione al database fallita",
      },
      { status: 500 }
    );
  }
}