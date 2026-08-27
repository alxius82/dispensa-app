import PulsanteTerminato from "./PulsanteTerminato";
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

  const dispensaResult = await pool.query(
    `
    SELECT
      p.prodotto_id,
      p.ean13,
      p.nome,
      p.formato,

      m.nome AS marca,

      c.categoria_id,
      c.nome AS categoria,

      ma.macroarea_id,
      ma.nome AS macroarea,

      dp.quantita,
      dp.aggiornato_il

    FROM dispensa.dispensa_prodotti dp

    JOIN dispensa.prodotti p
      ON p.prodotto_id = dp.prodotto_id

    JOIN dispensa.marche m
      ON m.marca_id = p.marca_id

    JOIN dispensa.categorie c
      ON c.categoria_id = p.categoria_id

    JOIN dispensa.macroaree ma
      ON ma.macroarea_id = c.macroarea_id

    WHERE dp.utente_id = $1
      AND dp.quantita > 0
      AND (
        $2 = ''
        OR p.nome ILIKE '%' || $2 || '%'
        OR m.nome ILIKE '%' || $2 || '%'
        OR c.nome ILIKE '%' || $2 || '%'
        OR ma.nome ILIKE '%' || $2 || '%'
        OR COALESCE(p.ean13, '') ILIKE '%' || $2 || '%'
      )

    ORDER BY
      ma.macroarea_id,
      c.nome,
      p.nome
    `,
    [utente.utente_id, q]
  );

  const statisticheResult = await pool.query(
    `
    SELECT
      (
        SELECT COUNT(*)
        FROM dispensa.dispensa_prodotti
        WHERE utente_id = $1
          AND quantita > 0
      ) AS prodotti_dispensa,

      (
        SELECT COALESCE(SUM(quantita), 0)
        FROM dispensa.dispensa_prodotti
        WHERE utente_id = $1
          AND quantita > 0
      ) AS unita_dispensa,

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

    ORDER BY
      s.data DESC,
      s.ora DESC NULLS LAST

    LIMIT 1
    `,
    [utente.utente_id]
  );

  const prodottiDispensa = dispensaResult.rows;

  const dispensaRaggruppata = prodottiDispensa.reduce(
    (macroaree, prodotto) => {
      const macroarea = prodotto.macroarea;
      const categoria = prodotto.categoria;

      if (!macroaree[macroarea]) {
        macroaree[macroarea] = {};
      }

      if (!macroaree[macroarea][categoria]) {
        macroaree[macroarea][categoria] = [];
      }

      macroaree[macroarea][categoria].push(prodotto);

      return macroaree;
    },
    {} as Record<
      string,
      Record<string, typeof prodottiDispensa>
    >
  );

  const statistiche = statisticheResult.rows[0];

  const ultimoAcquisto =
    ultimoAcquistoResult.rows[0] ?? null;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">

        {/* TITOLO */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900">
            La mia dispensa
          </h1>

          <p className="mt-2 text-gray-600">
            Ciao {utente.nome}. Qui trovi i prodotti che hai
            attualmente in dispensa.
          </p>
        </div>

        {/* STATISTICHE */}
        <section className="mt-8 grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Prodotti in dispensa
            </p>

            <p className="mt-2 text-3xl font-bold">
              {Number(statistiche.prodotti_dispensa)}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Unità totali
            </p>

            <p className="mt-2 text-3xl font-bold">
              {Number(
                statistiche.unita_dispensa
              ).toLocaleString("it-IT", {
                maximumFractionDigits: 3,
              })}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Scontrini
            </p>

            <p className="mt-2 text-3xl font-bold">
              {Number(statistiche.scontrini)}
            </p>
          </div>

          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-gray-500">
              Totale speso
            </p>

            <p className="mt-2 text-3xl font-bold">
              € {Number(statistiche.totale_speso).toFixed(2)}
            </p>
          </div>
        </section>

        {/* LINK RAPIDI */}
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link
            href="/#prodotti"
            className="rounded-2xl border bg-white p-5 font-semibold transition hover:shadow-md"
          >
            La mia dispensa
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

        {/* ULTIMO ACQUISTO */}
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

        {/* DISPENSA */}
        <section
          id="prodotti"
          className="mt-10 scroll-mt-24"
        >
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Prodotti nella mia dispensa
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Gli acquisti aumentano le quantità. Puoi
              correggerle o segnare un prodotto come terminato.
            </p>
          </div>

          {/* RICERCA */}
          <form className="mt-5" method="GET">
            <div className="flex gap-2">
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Cerca prodotto, categoria, macroarea, marca o EAN..."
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

          {/* DISPENSA VUOTA */}
          {prodottiDispensa.length === 0 ? (
            <div className="mt-6 rounded-2xl border bg-white p-6">
              {q ? (
                <>
                  <p className="font-semibold">
                    Nessun prodotto trovato.
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Prova con un altro nome, marca, categoria,
                    macroarea o EAN.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold">
                    La tua dispensa è vuota.
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Registra un nuovo acquisto per aggiungere
                    prodotti alla tua dispensa.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="mt-8 space-y-12">
              {Object.entries(dispensaRaggruppata).map(
                ([macroarea, categorie]) => (
                  <div key={macroarea}>

                    {/* MACROAREA */}
                    <h2 className="border-b border-gray-300 pb-3 text-2xl font-bold uppercase tracking-wide text-gray-900">
                      {macroarea}
                    </h2>

                    {/* CATEGORIE */}
                    <div className="mt-6 space-y-8">
                      {Object.entries(categorie).map(
                        ([categoria, prodotti]) => (
                          <div key={categoria}>
                            <h3 className="mb-4 text-lg font-bold text-gray-700">
                              {categoria}
                            </h3>

                            {/* PRODOTTI */}
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                              {prodotti.map((prodotto) => (
                                <div
                                  key={prodotto.prodotto_id}
                                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                                >
                                  <Link
                                    href={`/prodotti/${prodotto.prodotto_id}`}
                                    className="block transition hover:opacity-70"
                                  >
                                    <h4 className="text-lg font-bold text-gray-900">
                                      {prodotto.nome}
                                    </h4>

                                    <p className="mt-1 text-sm text-gray-600">
                                      {prodotto.marca}
                                    </p>
                                  </Link>

                                  <div className="mt-5 flex items-end justify-between gap-4">
                                    <div>
                                      <p className="text-xs text-gray-500">
                                        Quantità
                                      </p>

                                      <p className="mt-1 text-3xl font-bold">
                                        {Number(
                                          prodotto.quantita
                                        ).toLocaleString(
                                          "it-IT",
                                          {
                                            maximumFractionDigits: 3,
                                          }
                                        )}
                                      </p>
                                    </div>

                                    <span className="rounded-lg bg-gray-100 px-3 py-1 text-sm">
                                      {prodotto.formato ||
                                        "Formato non disponibile"}
                                    </span>
                                  </div>

                                  {/* GESTIONE QUANTITÀ */}
                                  <div className="mt-5 flex gap-2">
                                    {/* DIMINUISCI */}
                                    <form
                                      action="/api/dispensa/quantita"
                                      method="POST"
                                    >
                                      <input
                                        type="hidden"
                                        name="prodotto_id"
                                        value={prodotto.prodotto_id}
                                      />

                                      <input
                                        type="hidden"
                                        name="azione"
                                        value="diminuisci"
                                      />

                                      <button
                                        type="submit"
                                        className="h-10 w-10 rounded-xl border border-gray-300 text-xl font-bold transition hover:bg-gray-100"
                                        title="Diminuisci quantità"
                                      >
                                        −
                                      </button>
                                    </form>

                                    {/* AUMENTA */}
                                    <form
                                      action="/api/dispensa/quantita"
                                      method="POST"
                                    >
                                      <input
                                        type="hidden"
                                        name="prodotto_id"
                                        value={prodotto.prodotto_id}
                                      />

                                      <input
                                        type="hidden"
                                        name="azione"
                                        value="aumenta"
                                      />

                                      <button
                                        type="submit"
                                        className="h-10 w-10 rounded-xl border border-gray-300 text-xl font-bold transition hover:bg-gray-100"
                                        title="Aumenta quantità"
                                      >
                                        +
                                      </button>
                                    </form>

                                    {/* TERMINATO CON CONFERMA */}
                                    <PulsanteTerminato
                                      prodottoId={
                                        prodotto.prodotto_id
                                      }
                                    />
                                  </div>

                                  <p className="mt-4 text-xs text-gray-400">
                                    EAN:{" "}
                                    {prodotto.ean13 ||
                                      "non disponibile"}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}