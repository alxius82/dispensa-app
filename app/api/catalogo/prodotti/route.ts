import { pool } from "@/lib/db";
import { leggiSessione } from "@/lib/session";

export async function POST(request: Request) {
  const utente = await leggiSessione();

  if (!utente) {
    return new Response("Non autorizzato", {
      status: 401,
    });
  }

  const formData = await request.formData();

  const ean13 = String(
    formData.get("ean13") || ""
  ).trim();

  const nome = String(
    formData.get("nome") || ""
  ).trim();

  const marca = String(
    formData.get("marca") || ""
  ).trim();

  const formato = String(
    formData.get("formato") || ""
  ).trim();

  const categoriaId = Number(
    formData.get("categoria_id")
  );

  if (
    !ean13 ||
    !nome ||
    !marca ||
    !categoriaId
  ) {
    return new Response(
      "Dati prodotto mancanti.",
      { status: 400 }
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const esistente = await client.query(
      `
      SELECT prodotto_id
      FROM dispensa.prodotti
      WHERE ean13 = $1
      LIMIT 1
      `,
      [ean13]
    );

    if (esistente.rows.length > 0) {
      await client.query("ROLLBACK");

      return new Response(null, {
        status: 303,
        headers: {
          Location: `/prodotti/${esistente.rows[0].prodotto_id}`,
        },
      });
    }

    let marcaId: number;

    const marcaEsistente = await client.query(
      `
      SELECT marca_id
      FROM dispensa.marche
      WHERE LOWER(nome) = LOWER($1)
      LIMIT 1
      `,
      [marca]
    );

    if (marcaEsistente.rows.length > 0) {
      marcaId = Number(
        marcaEsistente.rows[0].marca_id
      );
    } else {
      const nuovaMarca = await client.query(
        `
        INSERT INTO dispensa.marche (nome)
        VALUES ($1)
        RETURNING marca_id
        `,
        [marca]
      );

      marcaId = Number(
        nuovaMarca.rows[0].marca_id
      );
    }

    const prodottoResult = await client.query(
      `
      INSERT INTO dispensa.prodotti (
        ean13,
        nome,
        formato,
        marca_id,
        categoria_id
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING prodotto_id
      `,
      [
        ean13,
        nome,
        formato || null,
        marcaId,
        categoriaId,
      ]
    );

    const prodottoId =
      prodottoResult.rows[0].prodotto_id;

    await client.query("COMMIT");

    return new Response(null, {
      status: 303,
      headers: {
        Location: `/prodotti/${prodottoId}`,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);

    return new Response(
      "Errore durante il salvataggio del prodotto.",
      { status: 500 }
    );
  } finally {
    client.release();
  }
}