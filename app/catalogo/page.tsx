import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import Link from "next/link";

type SearchParams = Promise<{
  q?: string;
}>;

export default async function CatalogoPage({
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
      c.nome AS categoria,
      ma.nome AS macroarea

    FROM dispensa.prodotti p

    JOIN dispensa.marche m
      ON m.marca_id = p.marca_id

    JOIN dispensa.categorie c
      ON c.categoria_id = p.categoria_id

    JOIN dispensa.macroaree ma
      ON ma.macroarea_id = c.macroarea_id

    WHERE
      $1 = ''
      OR p.nome ILIKE '%' || $1 || '%'
      OR m.nome ILIKE '%' || $1 || '%'
      OR c.nome ILIKE '%' || $1 || '%'
      OR ma.nome ILIKE '%' || $1 || '%'
      OR COALESCE(p.ean13, '') ILIKE '%' || $1 || '%'

    ORDER BY
      ma.macroarea_id,
      c.nome,
      p.nome
    `,
    [q]
  );

  const prodotti = prodottiResult.rows;

  const catalogoRaggruppato = prodotti.reduce(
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
      Record<string, typeof prodotti>
    >
  );

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              Catalogo prodotti
            </h1>

            <p className="mt-2 text-gray-600">
              Tutti i prodotti conosciuti da Dispensa.
            </p>
          </div>

          <Link
            href="/catalogo/nuovo"
            className="rounded-xl bg-black px-5 py-3 text-center font-semibold text-white transition hover:bg-gray-800"
          >
            + Cerca / aggiungi prodotto
          </Link>
        </div>

        <form className="mt-8" method="GET">
          <div className="flex gap-2">
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Cerca prodotto, marca, categoria, macroarea o EAN..."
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
          <div className="mt-10 space-y-12">
            {Object.entries(catalogoRaggruppato).map(
              ([macroarea, categorie]) => (
                <div key={macroarea}>
                  <h2 className="border-b border-gray-300 pb-3 text-2xl font-bold uppercase tracking-wide text-gray-900">
                    {macroarea}
                  </h2>

                  <div className="mt-6 space-y-8">
                    {Object.entries(categorie).map(
                      ([categoria, prodottiCategoria]) => (
                        <div key={categoria}>
                          <h3 className="mb-4 text-lg font-bold text-gray-700">
                            {categoria}
                          </h3>

                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {prodottiCategoria.map((prodotto) => (
                              <Link
                                key={prodotto.prodotto_id}
                                href={`/prodotti/${prodotto.prodotto_id}`}
                                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                              >
                                <h4 className="text-lg font-bold text-gray-900">
                                  {prodotto.nome}
                                </h4>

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
                                  EAN:{" "}
                                  {prodotto.ean13 ||
                                    "non disponibile"}
                                </p>
                              </Link>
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
      </div>
    </main>
  );
}