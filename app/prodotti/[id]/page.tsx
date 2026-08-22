import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ProdottoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {

  const utente = await leggiSessione();

if (!utente) {
  redirect("/login");
}
  const { id } = await params;

  const prodottoResult = await pool.query(
    `
    SELECT
      p.prodotto_id,
      p.nome,
      p.ean13,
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
    WHERE p.prodotto_id = $1
    `,
    [id]
  );

  if (prodottoResult.rows.length === 0) {
    notFound();
  }

  const prodotto = prodottoResult.rows[0];

  const acquistiResult = await pool.query(
    `
    SELECT
      rs.prezzo_unitario,
      rs.prezzo_totale,
      rs.quantita,
      s.data,
      s.ora,
      sup.nome AS supermercato,
      pv.nome AS punto_vendita
    FROM dispensa.righe_scontrino rs
    JOIN dispensa.scontrini s
      ON s.scontrino_id = rs.scontrino_id
    JOIN dispensa.punti_vendita pv
      ON pv.punto_vendita_id = s.punto_vendita_id
    JOIN dispensa.supermercati sup
      ON sup.supermercato_id = pv.supermercato_id
    WHERE rs.prodotto_id = $1
    ORDER BY s.data DESC, s.ora DESC
    `,
    [id]
  );

    const confrontoResult = await pool.query(
    `
    SELECT
      sup.nome AS supermercato,
      pv.nome AS punto_vendita,
      COUNT(*) AS numero_acquisti,
      MIN(rs.prezzo_unitario) AS prezzo_minimo,
      AVG(rs.prezzo_unitario) AS prezzo_medio,
      (
        ARRAY_AGG(
          rs.prezzo_unitario
          ORDER BY s.data DESC, s.ora DESC NULLS LAST
        )
      )[1] AS ultimo_prezzo
    FROM dispensa.righe_scontrino rs
    JOIN dispensa.scontrini s
      ON s.scontrino_id = rs.scontrino_id
    JOIN dispensa.punti_vendita pv
      ON pv.punto_vendita_id = s.punto_vendita_id
    JOIN dispensa.supermercati sup
      ON sup.supermercato_id = pv.supermercato_id
    WHERE rs.prodotto_id = $1
    GROUP BY
      sup.nome,
      pv.nome
    ORDER BY prezzo_medio ASC
    `,
    [id]
  );

  const confronto = confrontoResult.rows;

  const acquisti = acquistiResult.rows;

  const prezzi = acquisti
    .map((a) => Number(a.prezzo_unitario))
    .filter((p) => !Number.isNaN(p));

  const ultimoPrezzo = prezzi.length > 0 ? prezzi[0] : null;
  const minimo = prezzi.length > 0 ? Math.min(...prezzi) : null;
  const medio =
    prezzi.length > 0
      ? prezzi.reduce((somma, prezzo) => somma + prezzo, 0) / prezzi.length
      : null;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">
          <p className="text-sm font-semibold uppercase text-gray-500">
            {prodotto.categoria}
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            {prodotto.nome}
          </h1>

          <p className="mt-2 text-lg text-gray-600">
            {prodotto.marca}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <span className="rounded-lg bg-gray-100 px-3 py-2 text-sm">
              {prodotto.formato || "Formato non disponibile"}
            </span>

            <span className="rounded-lg bg-gray-100 px-3 py-2 text-sm">
              EAN: {prodotto.ean13 || "non disponibile"}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Ultimo prezzo</p>
            <p className="mt-2 text-2xl font-bold">
              {ultimoPrezzo !== null
                ? `€ ${ultimoPrezzo.toFixed(2)}`
                : "—"}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Prezzo minimo</p>
            <p className="mt-2 text-2xl font-bold">
              {minimo !== null ? `€ ${minimo.toFixed(2)}` : "—"}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Prezzo medio</p>
            <p className="mt-2 text-2xl font-bold">
              {medio !== null ? `€ ${medio.toFixed(2)}` : "—"}
            </p>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Storico acquisti</h2>

          {acquisti.length === 0 ? (
            <p className="mt-4 text-gray-500">
              Nessun acquisto registrato per questo prodotto.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {acquisti.map((acquisto, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">
                        {acquisto.supermercato}
                      </p>

                      <p className="text-sm text-gray-500">
                        {acquisto.punto_vendita}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {new Date(acquisto.data).toLocaleDateString("it-IT")}
                      </p>
                    </div>

                    <p className="text-xl font-bold">
                      € {Number(acquisto.prezzo_unitario).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">
            Confronto per punto vendita
          </h2>

          {confronto.length === 0 ? (
            <p className="mt-4 text-gray-500">
              Nessun dato disponibile per il confronto.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {confronto.map((riga, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-bold text-gray-900">
                        {riga.supermercato}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {riga.punto_vendita}
                      </p>

                      <p className="mt-2 text-sm text-gray-500">
                        {Number(riga.numero_acquisti)} acquisti
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-6 text-right">
                      <div>
                        <p className="text-xs text-gray-500">
                          Ultimo
                        </p>
                        <p className="font-bold">
                          € {Number(riga.ultimo_prezzo).toFixed(2)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">
                          Minimo
                        </p>
                        <p className="font-bold">
                          € {Number(riga.prezzo_minimo).toFixed(2)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">
                          Medio
                        </p>
                        <p className="font-bold">
                          € {Number(riga.prezzo_medio).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>


      </div>
    </main>
  );
}