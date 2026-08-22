import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import Link from "next/link";

type SearchParams = Promise<{
  q?: string;
}>;

export default async function Home({
  searchParams,
}: {
  searchParams: SearchParams;
}) {

    const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }

  const params = await searchParams;
  const q = (params.q ?? "").trim();

  const prodottiResult = await pool.query(
    `
    SELECT
      p.prodotto_id,
      p.ean13,
      p.nome,
      p.formato,
      m.nome AS marca,
      c.nome AS categoria
    FROM dispensa.prodotti p
    JOIN dispensa.marche m
      ON m.marca_id = p.marca_id
    JOIN dispensa.categorie c
      ON c.categoria_id = p.categoria_id
    WHERE
      $1 = ''
      OR p.nome ILIKE '%' || $1 || '%'
      OR m.nome ILIKE '%' || $1 || '%'
      OR c.nome ILIKE '%' || $1 || '%'
      OR COALESCE(p.ean13, '') ILIKE '%' || $1 || '%'
    ORDER BY p.nome
    LIMIT 44
    `,
    [q]
  );

  const statisticheResult = await pool.query(
  `
  SELECT
    (SELECT COUNT(*) FROM dispensa.prodotti) AS prodotti,

    (
      SELECT COUNT(*)
      FROM dispensa.scontrini
      WHERE utente_id = $1
    ) AS scontrini,

    (
      SELECT COALESCE(SUM(totale), 0)
      FROM dispensa.scontrini
      WHERE utente_id = $1
    ) AS totale_speso
  `,
  [utente.utente_id]
);

const ultimoAcquistoResult = await pool.query(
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
  WHERE s.utente_id = $1
  ORDER BY s.data DESC, s.ora DESC NULLS LAST
  LIMIT 1
  `,
  [utente.utente_id]
);

  const prodotti = prodottiResult.rows;
  const statistiche = statisticheResult.rows[0];
  const ultimoAcquisto = ultimoAcquistoResult.rows[0] ?? null;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              Dispensa
            </h1>

            <p className="mt-2 text-gray-600">
              La tua spesa, i tuoi prodotti, i tuoi prezzi.
            </p>
          </div>
        </div>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Prodotti</p>
            <p className="mt-2 text-3xl font-bold">
              {Number(statistiche.prodotti)}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Scontrini</p>
            <p className="mt-2 text-3xl font-bold">
              {Number(statistiche.scontrini)}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">Totale speso</p>
            <p className="mt-2 text-3xl font-bold">
              € {Number(statistiche.totale_speso).toFixed(2)}
            </p>
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link
            href="/"
            className="rounded-2xl border bg-white p-5 font-semibold transition hover:shadow-md"
          >
            Prodotti
          </Link>

          <Link
            href="/scontrini"
            className="rounded-2xl border bg-white p-5 font-semibold transition hover:shadow-md"
          >
            Scontrini
          </Link>

          <Link
            href="/nuovo-acquisto"
            className="rounded-2xl border bg-white p-5 font-semibold transition hover:shadow-md"
          >
            Nuovo acquisto
          </Link>
        </section>

        {ultimoAcquisto && (
          <section className="mt-8">
            <h2 className="text-2xl font-bold text-gray-900">
              Ultimo acquisto
            </h2>

            <Link
              href={`/scontrini/${ultimoAcquisto.scontrino_id}`}
              className="mt-4 block rounded-2xl border bg-white p-5 transition hover:shadow-md"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-bold">
                    {ultimoAcquisto.supermercato}
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    {ultimoAcquisto.punto_vendita}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    {new Date(
                      ultimoAcquisto.data
                    ).toLocaleDateString("it-IT")}
                    {ultimoAcquisto.ora
                      ? ` · ${ultimoAcquisto.ora}`
                      : ""}
                  </p>
                </div>

                <div className="text-2xl font-bold">
                  € {Number(ultimoAcquisto.totale).toFixed(2)}
                </div>
              </div>
            </Link>
          </section>
        )}

        <section id="prodotti" className="mt-10 scroll-mt-24">
          <h2 className="text-2xl font-bold text-gray-900">
            Cerca prodotti
          </h2>

          <form className="mt-4" method="GET">
            <div className="flex gap-2">
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Cerca prodotto, marca, categoria o EAN..."
                className="w-full rounded-xl border border-gray-300 bg-white p-4"
              />

              <button
                type="submit"
                className="rounded-xl bg-black px-6 py-3 font-semibold text-white"
              >
                Cerca
              </button>
            </div>
          </form>

          {q && (
            <p className="mt-3 text-sm text-gray-500">
              Ricerca: “{q}”
            </p>
          )}

          {prodotti.length === 0 ? (
            <div className="mt-6 rounded-2xl border bg-white p-6">
              Nessun prodotto trovato.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {prodotti.map((prodotto) => (
                <Link
                  key={prodotto.prodotto_id}
                  href={`/prodotti/${prodotto.prodotto_id}`}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {prodotto.categoria}
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-gray-900">
                    {prodotto.nome}
                  </h3>

                  <p className="mt-1 text-sm text-gray-600">
                    {prodotto.marca}
                  </p>

                  <div className="mt-4">
                    <span className="rounded-lg bg-gray-100 px-3 py-1 text-sm">
                      {prodotto.formato ||
                        "Formato non disponibile"}
                    </span>
                  </div>

                  <p className="mt-4 text-xs text-gray-400">
                    EAN: {prodotto.ean13 || "non disponibile"}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}