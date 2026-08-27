import { pool } from "@/lib/db";
import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";

type SearchParams = Promise<{
  ean?: string;
}>;

type OpenFoodFactsProduct = {
  code?: string;
  product_name?: string;
  brands?: string;
  quantity?: string;
  categories?: string;
  image_front_url?: string;
};

type OpenFoodFactsResponse = {
  product?: OpenFoodFactsProduct;
};

export default async function CercaProdottoPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }

  const params = await searchParams;

  const ean = (params.ean ?? "")
    .trim()
    .replace(/\D/g, "");

  /*
   * CONTROLLO EAN
   */
  if (!ean) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-bold">
            EAN non valido
          </h1>

          <p className="mt-3 text-gray-600">
            Inserisci un codice a barre valido.
          </p>

          <Link
            href="/catalogo/nuovo"
            className="mt-6 inline-block rounded-xl bg-black px-5 py-3 font-semibold text-white"
          >
            Torna indietro
          </Link>
        </div>
      </main>
    );
  }

  /*
   * 1. CERCHIAMO PRIMA NEL NOSTRO CATALOGO
   */
  const prodottoLocaleResult = await pool.query(
    `
    SELECT
      prodotto_id,
      nome,
      ean13
    FROM dispensa.prodotti
    WHERE ean13 = $1
    LIMIT 1
    `,
    [ean]
  );

  /*
   * Se esiste già, non creiamo duplicati:
   * apriamo direttamente la sua scheda.
   */
  if (prodottoLocaleResult.rows.length > 0) {
    const prodottoLocale =
      prodottoLocaleResult.rows[0];

    redirect(
      `/prodotti/${prodottoLocale.prodotto_id}`
    );
  }

  /*
   * 2. NON ESISTE DA NOI:
   * CERCHIAMO SU OPEN FOOD FACTS
   */
  let prodottoOFF: OpenFoodFactsProduct | null = null;

  try {
    const fields = [
      "code",
      "product_name",
      "brands",
      "quantity",
      "categories",
      "image_front_url",
    ].join(",");

    const response = await fetch(
      `https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(
        ean
      )}?fields=${encodeURIComponent(
        fields
      )}&lc=it&cc=it&product_type=food`,
      {
        headers: {
          "User-Agent":
            "Dispensa/0.1 (https://github.com/alxius82/dispensa-app)",
        },
        cache: "no-store",
      }
    );

    if (response.ok) {
      const data =
        (await response.json()) as OpenFoodFactsResponse;

      prodottoOFF = data.product ?? null;
    }
  } catch (error) {
    console.error(
      "Errore Open Food Facts:",
      error
    );
  }

  /*
   * 3. OPEN FOOD FACTS NON LO CONOSCE
   */
  if (!prodottoOFF) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-2xl">
          <Link
            href="/catalogo/nuovo"
            className="text-sm text-gray-500 hover:text-black"
          >
            ← Nuova ricerca
          </Link>

          <div className="mt-6 rounded-2xl border bg-white p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              EAN {ean}
            </p>

            <h1 className="mt-3 text-3xl font-bold">
              Prodotto non trovato
            </h1>

            <p className="mt-3 text-gray-600">
              Il prodotto non è presente nel catalogo di
              Dispensa e non è stato trovato su Open Food
              Facts.
            </p>

            <p className="mt-4 text-sm text-gray-500">
              Potremo inserirlo manualmente nel nostro
              catalogo.
            </p>

            <Link
              href={`/catalogo/nuovo/manuale?ean=${encodeURIComponent(
                ean
              )}`}
              className="mt-6 inline-block rounded-xl bg-black px-5 py-3 font-semibold text-white"
            >
              Inserisci manualmente
            </Link>
          </div>
        </div>
      </main>
    );
  }

  /*
   * 4. PRODOTTO TROVATO SU OPEN FOOD FACTS
   */
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/catalogo/nuovo"
          className="text-sm text-gray-500 hover:text-black"
        >
          ← Nuova ricerca
        </Link>

        <div className="mt-6 rounded-2xl border bg-white p-6">
          <div className="flex flex-col gap-6 sm:flex-row">
            {prodottoOFF.image_front_url && (
              <div className="shrink-0">
                <img
                  src={prodottoOFF.image_front_url}
                  alt={
                    prodottoOFF.product_name ||
                    "Prodotto"
                  }
                  className="h-48 w-48 rounded-xl border bg-white object-contain p-2"
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold uppercase tracking-wide text-green-700">
                Trovato su Open Food Facts
              </p>

              <h1 className="mt-2 text-3xl font-bold text-gray-900">
                {prodottoOFF.product_name ||
                  "Nome non disponibile"}
              </h1>

              <div className="mt-5 space-y-2 text-sm">
                <p>
                  <span className="font-semibold">
                    EAN:
                  </span>{" "}
                  {ean}
                </p>

                <p>
                  <span className="font-semibold">
                    Marca:
                  </span>{" "}
                  {prodottoOFF.brands ||
                    "Non disponibile"}
                </p>

                <p>
                  <span className="font-semibold">
                    Formato:
                  </span>{" "}
                  {prodottoOFF.quantity ||
                    "Non disponibile"}
                </p>

                <p>
                  <span className="font-semibold">
                    Categorie Open Food Facts:
                  </span>{" "}
                  {prodottoOFF.categories ||
                    "Non disponibili"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t pt-6">
            <p className="text-sm text-gray-600">
              Questi dati arrivano da Open Food Facts.
              Prima di inserirli nel catalogo di Dispensa
              potrai controllarli e scegliere la nostra
              macroarea e categoria.
            </p>

            <form
              action="/catalogo/nuovo/conferma"
              method="GET"
              className="mt-5"
            >
              <input
                type="hidden"
                name="ean"
                value={ean}
              />

              <button
                type="submit"
                className="w-full rounded-xl bg-black px-6 py-4 font-semibold text-white"
              >
                Continua
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}