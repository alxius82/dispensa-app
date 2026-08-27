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

  const prodottoId = Number(
    formData.get("prodotto_id")
  );

  const azione = String(
    formData.get("azione") || ""
  );

  if (!prodottoId) {
    return new Response("Prodotto non valido", {
      status: 400,
    });
  }

  if (!["aumenta", "diminuisci", "terminato"].includes(azione)) {
    return new Response("Azione non valida", {
      status: 400,
    });
  }

  if (azione === "aumenta") {
    await pool.query(
      `
      UPDATE dispensa.dispensa_prodotti
      SET
        quantita = quantita + 1,
        aggiornato_il = NOW()
      WHERE utente_id = $1
        AND prodotto_id = $2
      `,
      [utente.utente_id, prodottoId]
    );
  }

  if (azione === "diminuisci") {
    await pool.query(
      `
      UPDATE dispensa.dispensa_prodotti
      SET
        quantita = GREATEST(quantita - 1, 0),
        aggiornato_il = NOW()
      WHERE utente_id = $1
        AND prodotto_id = $2
      `,
      [utente.utente_id, prodottoId]
    );
  }

  if (azione === "terminato") {
    await pool.query(
      `
      UPDATE dispensa.dispensa_prodotti
      SET
        quantita = 0,
        aggiornato_il = NOW()
      WHERE utente_id = $1
        AND prodotto_id = $2
      `,
      [utente.utente_id, prodottoId]
    );
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: "/#prodotti",
    },
  });
}