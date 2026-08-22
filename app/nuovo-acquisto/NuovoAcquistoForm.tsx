"use client";

import { useState } from "react";

type Prodotto = {
  prodotto_id: number;
  nome: string;
  ean13: string | null;
  ultimo_prezzo: string | null;
  ultimo_supermercato: string | null;
  ultimo_punto_vendita: string | null;
  ultima_data: string | null;
};

type PuntoVendita = {
  punto_vendita_id: number;
  supermercato: string;
  nome: string;
};

type Riga = {
  prodotto_id: string;
  quantita: string;
  prezzo_unitario: string;
  ricerca: string;
};

export default function NuovoAcquistoForm({
  prodotti,
  puntiVendita,
}: {
  prodotti: Prodotto[];
  puntiVendita: PuntoVendita[];
}) {
  const [righe, setRighe] = useState<Riga[]>([
    {
      prodotto_id: "",
      quantita: "1",
      prezzo_unitario: "",
      ricerca: "",
    },
  ]);

  function aggiungiRiga() {
    setRighe([
      ...righe,
      {
        prodotto_id: "",
        quantita: "1",
        prezzo_unitario: "",
        ricerca: "",
      },
    ]);
  }

  function rimuoviRiga(index: number) {
    setRighe(righe.filter((_, i) => i !== index));
  }

  function aggiornaRiga(
    index: number,
    campo: keyof Riga,
    valore: string
  ) {
    const nuoveRighe = [...righe];

    nuoveRighe[index] = {
      ...nuoveRighe[index],
      [campo]: valore,
    };

    setRighe(nuoveRighe);
  }

  const totale = righe.reduce((somma, riga) => {
    const quantita = Number(riga.quantita.replace(",", "."));
    const prezzo = Number(riga.prezzo_unitario.replace(",", "."));

    if (Number.isNaN(quantita) || Number.isNaN(prezzo)) {
      return somma;
    }

    return somma + quantita * prezzo;
  }, 0);

  return (
    <form
      action="/api/nuovo-acquisto"
      method="POST"
      className="mt-8 space-y-6"
    >
      <div className="rounded-2xl border bg-white p-6">
        <div>
          <label className="mb-2 block text-sm font-semibold">
            Punto vendita
          </label>

          <select
            name="punto_vendita_id"
            required
            className="w-full rounded-xl border p-3"
          >
            <option value="">Seleziona...</option>

            {puntiVendita.map((pv) => (
              <option
                key={pv.punto_vendita_id}
                value={pv.punto_vendita_id}
              >
                {pv.supermercato} - {pv.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Data
            </label>

            <input
              type="date"
              name="data"
              required
              className="w-full rounded-xl border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Ora
            </label>

            <input
              type="time"
              name="ora"
              className="w-full rounded-xl border p-3"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {righe.map((riga, index) => {
          const ricerca = riga.ricerca.trim().toLowerCase();

          const prodottiFiltrati = prodotti.filter((prodotto) => {
            if (!ricerca) {
              return true;
            }

            const nome = prodotto.nome.toLowerCase();
            const ean = prodotto.ean13 ?? "";

            return (
              nome.includes(ricerca) ||
              ean.includes(ricerca)
            );
          });

          const prodottoSelezionato = prodotti.find(
  (p) => Number(p.prodotto_id) === Number(riga.prodotto_id)
);

          const prezzoInserito = Number(
            riga.prezzo_unitario.replace(",", ".")
          );

          const ultimoPrezzo = prodottoSelezionato?.ultimo_prezzo
            ? Number(prodottoSelezionato.ultimo_prezzo)
            : null;

          const differenza =
            ultimoPrezzo !== null &&
            !Number.isNaN(prezzoInserito) &&
            riga.prezzo_unitario !== ""
              ? prezzoInserito - ultimoPrezzo
              : null;

          return (
            <div
              key={index}
              className="rounded-2xl border bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold">
                  Prodotto {index + 1}
                </h2>

                {righe.length > 1 && (
                  <button
                    type="button"
                    onClick={() => rimuoviRiga(index)}
                    className="text-sm text-red-600"
                  >
                    Rimuovi
                  </button>
                )}
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-semibold">
                  Cerca prodotto o EAN
                </label>

                <input
                  type="text"
                  value={riga.ricerca}
                  onChange={(e) =>
                    aggiornaRiga(
                      index,
                      "ricerca",
                      e.target.value
                    )
                  }
                  placeholder="Es. Barilla, Baiocchi o 807680..."
                  className="w-full rounded-xl border p-3"
                />
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-sm font-semibold">
                  Prodotto
                </label>

                <select
                  name="prodotto_id"
                  value={riga.prodotto_id}
                  onChange={(e) =>
                    aggiornaRiga(
                      index,
                      "prodotto_id",
                      e.target.value
                    )
                  }
                  required
                  className="w-full rounded-xl border p-3"
                >
                  <option value="">
                    {prodottiFiltrati.length === 0
                      ? "Nessun prodotto trovato"
                      : "Seleziona..."}
                  </option>

                  {prodottiFiltrati.map((p) => (
                    <option
                      key={p.prodotto_id}
                      value={p.prodotto_id}
                    >
                      {p.nome}
                      {p.ean13 ? ` — EAN ${p.ean13}` : ""}
                    </option>
                  ))}
                </select>

                {prodottoSelezionato && (
                  <div className="mt-4 rounded-xl bg-gray-50 p-4">
                    {ultimoPrezzo !== null ? (
                      <>
                        <p className="text-sm text-gray-500">
                          Ultimo prezzo pagato
                        </p>

                        <p className="mt-1 text-xl font-bold">
                          € {ultimoPrezzo.toFixed(2)}
                        </p>

                        <p className="mt-1 text-sm text-gray-600">
                          {prodottoSelezionato.ultimo_supermercato}
                          {prodottoSelezionato.ultimo_punto_vendita
                            ? ` · ${prodottoSelezionato.ultimo_punto_vendita}`
                            : ""}
                        </p>

                        {prodottoSelezionato.ultima_data && (
                          <p className="mt-1 text-xs text-gray-500">
                            {prodottoSelezionato.ultima_data}
                          </p>
                        )}

                        {differenza !== null && (
                          <p className="mt-3 text-sm font-semibold">
                            {Math.abs(differenza) < 0.005
                              ? "Stesso prezzo dell’ultimo acquisto"
                              : differenza > 0
                              ? `€ ${differenza.toFixed(2)} in più dell’ultima volta`
                              : `€ ${Math.abs(differenza).toFixed(2)} in meno dell’ultima volta`}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">
                        Nessun acquisto precedente registrato.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Quantità
                  </label>

                  <input
                    type="number"
                    name="quantita"
                    step="0.001"
                    min="0.001"
                    value={riga.quantita}
                    onChange={(e) =>
                      aggiornaRiga(
                        index,
                        "quantita",
                        e.target.value
                      )
                    }
                    required
                    className="w-full rounded-xl border p-3"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Prezzo unitario
                  </label>

                  <input
                    type="number"
                    name="prezzo_unitario"
                    step="0.01"
                    min="0"
                    value={riga.prezzo_unitario}
                    onChange={(e) =>
                      aggiornaRiga(
                        index,
                        "prezzo_unitario",
                        e.target.value
                      )
                    }
                    required
                    className="w-full rounded-xl border p-3"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={aggiungiRiga}
        className="w-full rounded-xl border border-gray-300 bg-white px-5 py-3 font-semibold"
      >
        + Aggiungi prodotto
      </button>

      <div className="rounded-2xl border bg-white p-6">
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">
            Totale
          </span>

          <span className="text-3xl font-bold">
            € {totale.toFixed(2)}
          </span>
        </div>

        <button
          type="submit"
          className="mt-6 w-full rounded-xl bg-black px-5 py-3 font-semibold text-white"
        >
          Salva scontrino
        </button>
      </div>
    </form>
  );
}