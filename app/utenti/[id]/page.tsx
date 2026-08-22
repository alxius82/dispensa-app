import { pool } from "@/lib/db";
import { leggiSessione } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";

export default async function DettaglioUtentePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await leggiSessione();

  if (!admin) {
    redirect("/login");
  }

  if (admin.ruolo !== "admin") {
    redirect("/");
  }

  const { id } = await params;

  const result = await pool.query(
    `
    SELECT
      utente_id,
      nome,
      cognome,
      email,
      ruolo,
      attivo,
      creato_il,
      aggiornato_il
    FROM dispensa.utenti
    WHERE utente_id = $1
    `,
    [id]
  );

  if (result.rows.length === 0) {
    notFound();
  }

  const utente = result.rows[0];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/utenti"
          className="text-sm text-gray-500 hover:text-black"
        >
          ← Utenti
        </Link>

        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {utente.nome} {utente.cognome || ""}
              </h1>

              <p className="mt-2 text-gray-600">
                {utente.email}
              </p>

              <p className="mt-4 text-sm text-gray-500">
                ID utente: {utente.utente_id}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Ruolo: {utente.ruolo}
              </p>
            </div>

            <span className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold">
              {utente.attivo ? "Attivo" : "Disattivato"}
            </span>
          </div>

          <div className="mt-8 border-t pt-6">
            <h2 className="text-xl font-bold">
              Stato account
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              {utente.attivo
                ? "L'utente può accedere a Dispensa."
                : "L'utente non può accedere a Dispensa."}
            </p>

            {Number(utente.utente_id) === admin.utente_id ? (
              <p className="mt-5 rounded-xl bg-gray-100 p-4 text-sm text-gray-600">
                Non puoi disattivare il tuo stesso account mentre sei connesso.
              </p>
            ) : (
              <form
                action={`/api/utenti/${utente.utente_id}/stato`}
                method="POST"
                className="mt-5"
              >
                <input
                  type="hidden"
                  name="attivo"
                  value={utente.attivo ? "false" : "true"}
                />

                <button
                  type="submit"
                  className="rounded-xl bg-black px-5 py-3 font-semibold text-white"
                >
                  {utente.attivo
                    ? "Disattiva utente"
                    : "Riattiva utente"}
                </button>
              </form>
            )}
          </div>

          <div className="mt-8 border-t pt-6">
            <h2 className="text-xl font-bold">
              Reimposta password
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Imposta una nuova password per questo utente.
            </p>

            <form
              action={`/api/utenti/${utente.utente_id}/password`}
              method="POST"
              className="mt-5 space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Nuova password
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
                  Ripeti password
                </label>

                <input
                  type="password"
                  name="conferma"
                  minLength={8}
                  required
                  className="w-full rounded-xl border p-3"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-black px-5 py-3 font-semibold text-white"
              >
                Reimposta password
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}