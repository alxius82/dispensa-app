import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function NuovoUtentePage() {
  const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }

  if (utente.ruolo !== "admin") {
    redirect("/");
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Nuovo utente
        </h1>

        <p className="mt-2 text-gray-600">
          Crea un nuovo account per Dispensa.
        </p>

        <form
          action="/api/utenti"
          method="POST"
          className="mt-8 space-y-5 rounded-2xl border bg-white p-6"
        >
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Nome
            </label>

            <input
              type="text"
              name="nome"
              required
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Cognome
            </label>

            <input
              type="text"
              name="cognome"
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Email
            </label>

            <input
              type="email"
              name="email"
              required
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Password iniziale
            </label>

            <input
              type="password"
              name="password"
              minLength={8}
              required
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Ruolo
            </label>

            <select
              name="ruolo"
              defaultValue="utente"
              className="w-full rounded-xl border p-3"
            >
              <option value="utente">Utente</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-black px-5 py-3 font-semibold text-white"
          >
            Crea utente
          </button>
        </form>
      </div>
    </main>
  );
}