import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";

type SearchParams = Promise<{
  ean?: string;
}>;

type OpenFoodFactsProduct = {
  product_name?: string;
  brands?: string;
  quantity?: string;
};

type OpenFoodFactsResponse = {
  product?: OpenFoodFactsProduct;
};

export default async function ConfermaProdottoPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }

  const params = await searchParams;
  const ean = (params.ean ?? "").trim();

  if (!ean) {
    redirect("/catalogo/nuovo");
  }

  let prodottoOFF: OpenFoodFactsProduct | null = null;

  try {
    const fields = [
      "product_name",
      "brands",
      "quantity",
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
    console.error("Errore Open Food Facts:", error);
  }

  if (!prodottoOFF) {
    redirect(
      `/catalogo/nuovo/manuale?ean=${encodeURIComponent(ean)}`
    );
  }

  const categorieResult = await pool.query(`
    SELECT
      c.categoria_id,
      c.nome AS categoria,
      m.nome AS macroarea
    FROM dispensa.categorie c
    JOIN dispensa.macroaree m
      ON m.macroarea_id = c.macroarea_id
    ORDER BY
      m.macroarea_id,
      c.nome
  `);

  const categorie = categorieResult.rows;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Conferma prodotto
        </h1>

        <p className="mt-2 text-gray-600">
          Controlla i dati e scegli la categoria di Dispensa.
        </p>

        <form
          action="/api/catalogo/prodotti"
          method="POST"
          className="mt-8 space-y-5 rounded-2xl border bg-white p-6"
        >
          <input
            type="hidden"
            name="ean13"
            value={ean}
          />

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Nome prodotto
            </label>

            <input
              type="text"
              name="nome"
              defaultValue={
                prodottoOFF.product_name ?? ""
              }
              required
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Marca
            </label>

            <input
              type="text"
              name="marca"
              defaultValue={
                prodottoOFF.brands ?? ""
              }
              required
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Formato
            </label>

            <input
              type="text"
              name="formato"
              defaultValue={
                prodottoOFF.quantity ?? ""
              }
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Categoria
            </label>

            <select
              name="categoria_id"
              required
              className="w-full rounded-xl border p-3"
            >
              <option value="">
                Seleziona categoria...
              </option>

              {categorie.map((c) => (
                <option
                  key={c.categoria_id}
                  value={c.categoria_id}
                >
                  {c.macroarea} — {c.categoria}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-black px-5 py-3 font-semibold text-white"
          >
            Salva nel catalogo
          </button>
        </form>
      </div>
    </main>
  );
}