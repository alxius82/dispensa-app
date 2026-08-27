import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function NuovoProdottoPage() {
  const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/catalogo"
          className="text-sm text-gray-500 transition hover:text-black"
        >
          ← Torna al catalogo
        </Link>

        <h1 className="mt-6 text-4xl font-bold text-gray-900">
          Aggiungi prodotto
        </h1>

        <p className="mt-2 text-gray-600">
          Inserisci il codice a barre del prodotto.
        </p>

        <div className="mt-8 rounded-2xl border bg-white p-6">
          <form
            action="/catalogo/nuovo/cerca"
            method="GET"
          >
            <label
              htmlFor="ean"
              className="text-sm font-semibold text-gray-700"
            >
              Codice EAN
            </label>

            <input
              id="ean"
              name="ean"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Es. 8001234567890"
              className="mt-2 w-full rounded-xl border border-gray-300 p-4 text-lg"
              required
            />

            <p className="mt-2 text-sm text-gray-500">
              Cercheremo prima nel catalogo di Dispensa e,
              se necessario, su Open Food Facts.
            </p>

            <button
              type="submit"
              className="mt-6 w-full rounded-xl bg-black px-6 py-4 font-semibold text-white transition hover:bg-gray-800"
            >
              Cerca prodotto
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}