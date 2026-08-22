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
    const result = await pool.query(`
      SELECT
        p.prodotto_id,
        p.ean13,
        p.nome,
        p.formato,
        p.peso_netto,
        p.unita_misura,
        m.nome AS marca,
        c.nome AS categoria
      FROM dispensa.prodotti p
      JOIN dispensa.marche m
        ON m.marca_id = p.marca_id
      JOIN dispensa.categorie c
        ON c.categoria_id = p.categoria_id
      ORDER BY p.nome
      LIMIT 12
    `);

    return Response.json({
      ok: true,
      prodotti: result.rows,
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      {
        ok: false,
        errore: "Impossibile caricare i prodotti",
      },
      { status: 500 }
    );
  }
}