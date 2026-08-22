import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import Link from "next/link";
import NuovoAcquistoForm from "./NuovoAcquistoForm";

export default async function NuovoAcquistoPage() {
  const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }
  const prodottiResult = await pool.query(`
    SELECT
      p.prodotto_id,
      p.nome,
      p.ean13,

      ultimo.prezzo_unitario AS ultimo_prezzo,
      ultimo.supermercato AS ultimo_supermercato,
      ultimo.punto_vendita AS ultimo_punto_vendita,
      ultimo.data AS ultima_data

    FROM dispensa.prodotti p

    LEFT JOIN LATERAL (
      SELECT
        rs.prezzo_unitario,
        sup.nome AS supermercato,
        pv.nome AS punto_vendita,
        TO_CHAR(s.data, 'DD/MM/YYYY') AS data

      FROM dispensa.righe_scontrino rs

      JOIN dispensa.scontrini s
        ON s.scontrino_id = rs.scontrino_id

      JOIN dispensa.punti_vendita pv
        ON pv.punto_vendita_id = s.punto_vendita_id

      JOIN dispensa.supermercati sup
        ON sup.supermercato_id = pv.supermercato_id

      WHERE rs.prodotto_id = p.prodotto_id

      ORDER BY
        s.data DESC,
        s.ora DESC NULLS LAST

      LIMIT 1
    ) ultimo ON TRUE

    ORDER BY p.nome
  `);

  const puntiVenditaResult = await pool.query(`
    SELECT
      pv.punto_vendita_id,
      sup.nome AS supermercato,
      pv.nome

    FROM dispensa.punti_vendita pv

    JOIN dispensa.supermercati sup
      ON sup.supermercato_id = pv.supermercato_id

    ORDER BY
      sup.nome,
      pv.nome
  `);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">


        <h1 className="mt-5 text-3xl font-bold">
          Nuovo acquisto
        </h1>

        <p className="mt-2 text-gray-600">
          Inserisci tutti i prodotti dello stesso scontrino.
        </p>

        <NuovoAcquistoForm
          prodotti={prodottiResult.rows}
          puntiVendita={puntiVenditaResult.rows}
        />

      </div>
    </main>
  );
}