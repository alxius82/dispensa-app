import { leggiSessione } from "@/lib/session";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import Link from "next/link";

export default async function ScontriniPage() {
    const utente = await leggiSessione();

  if (!utente) {
    redirect("/login");
  }
  

  const result = await pool.query(
  `
  SELECT
    s.scontrino_id,
    s.data,
    s.ora,
    s.totale,
    sup.nome AS supermercato,
    pv.nome AS punto_vendita,
    COUNT(rs.riga_scontrino_id) AS numero_prodotti
  FROM dispensa.scontrini s
  JOIN dispensa.punti_vendita pv
    ON pv.punto_vendita_id = s.punto_vendita_id
  JOIN dispensa.supermercati sup
    ON sup.supermercato_id = pv.supermercato_id
  LEFT JOIN dispensa.righe_scontrino rs
    ON rs.scontrino_id = s.scontrino_id
  WHERE s.utente_id = $1
  GROUP BY
    s.scontrino_id,
    s.data,
    s.ora,
    s.totale,
    sup.nome,
    pv.nome
  ORDER BY s.data DESC, s.ora DESC
  `,
  [utente.utente_id]
);

  const scontrini = result.rows;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              Scontrini
            </h1>
            <p className="mt-2 text-gray-600">
              Storico degli acquisti registrati.
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-4">
          {scontrini.map((scontrino) => (
            <Link
              key={scontrino.scontrino_id}
              href={`/scontrini/${scontrino.scontrino_id}`}
              className="block rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {scontrino.supermercato}
                  </h2>

                  <p className="mt-1 text-sm text-gray-600">
                    {scontrino.punto_vendita}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    {new Date(scontrino.data).toLocaleDateString("it-IT")}
                    {scontrino.ora ? ` · ${scontrino.ora}` : ""}
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    {scontrino.numero_prodotti} prodotti
                  </p>
                </div>

                <div className="text-2xl font-bold text-gray-900">
                  € {Number(scontrino.totale).toFixed(2)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}