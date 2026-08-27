"use client";

export default function PulsanteTerminato({
  prodottoId,
}: {
  prodottoId: number;
}) {
  function confermaInvio(
    event: React.FormEvent<HTMLFormElement>
  ) {
    const confermato = window.confirm(
      "Segnare questo prodotto come terminato?"
    );

    if (!confermato) {
      event.preventDefault();
    }
  }

  return (
    <form
      action="/api/dispensa/quantita"
      method="POST"
      onSubmit={confermaInvio}
      className="flex-1"
    >
      <input
        type="hidden"
        name="prodotto_id"
        value={prodottoId}
      />

      <input
        type="hidden"
        name="azione"
        value="terminato"
      />

      <button
        type="submit"
        className="h-10 w-full rounded-xl border border-gray-300 px-3 text-sm font-semibold transition hover:bg-gray-100"
      >
        Terminato
      </button>
    </form>
  );
}