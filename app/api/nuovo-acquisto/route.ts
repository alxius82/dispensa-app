import { leggiSessione } from "@/lib/session";
import { pool } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const utente = await leggiSessione();

  if (!utente) {
    return new Response("Non autorizzato", {
      status: 401,
    });
  }

  const formData = await request.formData();

  const puntoVenditaId = Number(
    formData.get("punto_vendita_id")
  );

  const data = String(formData.get("data"));
  const ora = String(formData.get("ora") || "");

  const prodotti = formData.getAll("prodotto_id");
  const quantita = formData.getAll("quantita");
  const prezzi = formData.getAll("prezzo_unitario");

  if (
    !puntoVenditaId ||
    !data ||
    prodotti.length === 0 ||
    prodotti.length !== quantita.length ||
    prodotti.length !== prezzi.length
  ) {
    return NextResponse.json(
      {
        ok: false,
        errore: "Dati mancanti o non validi",
      },
      { status: 400 }
    );
  }

  const righe = prodotti.map((prodotto, index) => {
    const prodottoId = Number(prodotto);

    const q = Number(
      String(quantita[index]).replace(",", ".")
    );

    const prezzo = Number(
      String(prezzi[index]).replace(",", ".")
    );

    return {
      prodottoId,
      quantita: q,
      prezzoUnitario: prezzo,
      prezzoTotale: q * prezzo,
    };
  });

  const righeNonValide = righe.some(
    (riga) =>
      !riga.prodottoId ||
      !riga.quantita ||
      Number.isNaN(riga.prezzoUnitario)
  );

  if (righeNonValide) {
    return NextResponse.json(
      {
        ok: false,
        errore: "Una o più righe non sono valide",
      },
      { status: 400 }
    );
  }

  const totale = righe.reduce(
    (somma, riga) => somma + riga.prezzoTotale,
    0
  );

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const scontrinoResult = await client.query(
      `
      INSERT INTO dispensa.scontrini (
        utente_id,
        punto_vendita_id,
        data,
        ora,
        totale,
        note
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING scontrino_id
      `,
      [
        utente.utente_id,
        puntoVenditaId,
        data,
        ora || null,
        totale,
        "Inserito dalla web app",
      ]
    );

    const scontrinoId =
      scontrinoResult.rows[0].scontrino_id;

    for (const riga of righe) {
      // Registra il prodotto nello storico dello scontrino
      await client.query(
        `
        INSERT INTO dispensa.righe_scontrino (
          scontrino_id,
          prodotto_id,
          quantita,
          prezzo_unitario,
          prezzo_totale,
          sconto,
          note
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        `,
        [
          scontrinoId,
          riga.prodottoId,
          riga.quantita,
          riga.prezzoUnitario,
          riga.prezzoTotale,
          0,
          "Inserito dalla web app",
        ]
      );

      // Aggiorna la dispensa personale dell'utente
      await client.query(
        `
        INSERT INTO dispensa.dispensa_prodotti (
          utente_id,
          prodotto_id,
          quantita,
          aggiornato_il
        )
        VALUES ($1, $2, $3, NOW())

        ON CONFLICT (utente_id, prodotto_id)
        DO UPDATE SET
          quantita =
            dispensa.dispensa_prodotti.quantita
            + EXCLUDED.quantita,
          aggiornato_il = NOW()
        `,
        [
          utente.utente_id,
          riga.prodottoId,
          riga.quantita,
        ]
      );
    }

    await client.query("COMMIT");

    return new Response(null, {
      status: 303,
      headers: {
        Location: `/scontrini/${scontrinoId}`,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);

    return NextResponse.json(
      {
        ok: false,
        errore: "Errore durante il salvataggio",
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}