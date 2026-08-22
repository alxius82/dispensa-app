import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ScontrinoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {

    const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }
  const { id } = await params;

  const scontrinoResult = await pool.query(
  `
  SELECT
    s.scontrino_id,
    s.data,
    s.ora,
    s.totale,
    sup.nome AS supermercato,
    pv.nome AS punto_vendita
  FROM dispensa.scontrini s
  JOIN dispensa.punti_vendita pv
    ON pv.punto_vendita_id = s.punto_vendita_id
  JOIN dispensa.supermercati sup
    ON sup.supermercato_id = pv.supermercato_id
  WHERE s.scontrino_id = $1
    AND s.utente_id = $2
  `,
  [id, utente.utente_id]
);

  if (scontrinoResult.rows.length === 0) {
    notFound();
  }

  const scontrino = scontrinoResult.rows[0];

  const righeResult = await pool.query(
    `
    SELECT
      rs.riga_scontrino_id,
      rs.quantita,
      rs.prezzo_unitario,
      rs.prezzo_totale,
      p.prodotto_id,
      p.nome AS prodotto,
      p.formato,
      m.nome AS marca
    FROM dispensa.righe_scontrino rs
    JOIN dispensa.prodotti p
      ON p.prodotto_id = rs.prodotto_id
    JOIN dispensa.marche m
      ON m.marca_id = p.marca_id
    WHERE rs.scontrino_id = $1
    ORDER BY rs.riga_scontrino_id
    `,
    [id]
  );

  const righe = righeResult.rows;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">
          <h1 className="text-3xl font-bold text-gray-900">
            {scontrino.supermercato}
          </h1>

          <p className="mt-2 text-gray-600">
            {scontrino.punto_vendita}
          </p>

          <p className="mt-3 text-sm text-gray-500">
            {new Date(scontrino.data).toLocaleDateString("it-IT")}
            {scontrino.ora ? ` · ${scontrino.ora}` : ""}
          </p>

          <div className="mt-5 text-3xl font-bold">
            € {Number(scontrino.totale).toFixed(2)}
          </div>
        </div>

        <section className="mt-8">
          <h2 className="text-2xl font-bold text-gray-900">
            Prodotti acquistati
          </h2>

          <div className="mt-4 space-y-3">
            {righe.map((riga) => (
              <Link
                key={riga.riga_scontrino_id}
                href={`/prodotti/${riga.prodotto_id}`}
                className="block rounded-2xl border border-gray-200 bg-white p-5 transition hover:shadow-md"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-bold text-gray-900">
                      {riga.prodotto}
                    </h3>

                    <p className="mt-1 text-sm text-gray-600">
                      {riga.marca}
                      {riga.formato ? ` · ${riga.formato}` : ""}
                    </p>

                    <p className="mt-2 text-sm text-gray-500">
                      Quantità: {Number(riga.quantita).toLocaleString("it-IT", {
  maximumFractionDigits: 3,
})}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-gray-500">
                      € {Number(riga.prezzo_unitario).toFixed(2)} cad.
                    </p>

                    <p className="mt-1 text-xl font-bold text-gray-900">
                      € {Number(riga.prezzo_totale).toFixed(2)}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}