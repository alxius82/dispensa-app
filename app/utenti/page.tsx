import { pool } from "@/lib/db";
import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function UtentiPage() {
  const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }

  if (utente.ruolo !== "admin") {
    redirect("/");
  }

  const result = await pool.query(`
    SELECT
      utente_id,
      nome,
      cognome,
      email,
      ruolo,
      attivo,
      creato_il
    FROM dispensa.utenti
    ORDER BY utente_id
  `);

  const utenti = result.rows;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              Utenti
            </h1>

            <p className="mt-2 text-gray-600">
              Gestione degli account di Dispensa.
            </p>
          </div>

          <Link
            href="/utenti/nuovo"
            className="rounded-xl bg-black px-5 py-3 text-center font-semibold text-white"
          >
            + Nuovo utente
          </Link>
        </div>

        <div className="mt-8 space-y-4">
          {utenti.map((u) => (
            <Link
              key={u.utente_id}
              href={`/utenti/${u.utente_id}`}
              className="block rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {u.nome} {u.cognome || ""}
                  </h2>

                  <p className="mt-1 text-sm text-gray-600">
                    {u.email}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    ID: {u.utente_id} · Ruolo: {u.ruolo}
                  </p>
                </div>

                <div>
                  {u.attivo ? (
                    <span className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-semibold">
                      Attivo
                    </span>
                  ) : (
                    <span className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-500">
                      Disattivato
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}