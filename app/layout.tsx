import type { Metadata } from "next";
import Link from "next/link";
import { leggiSessione } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dispensa",
  description: "La tua spesa, i tuoi prodotti, i tuoi prezzi.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const utente = await leggiSessione();

  return (
    <html lang="it">
      <body className="bg-gray-50 text-gray-900">
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
            <Link
              href="/"
              className="text-xl font-bold tracking-tight"
            >
              Dispensa
            </Link>

            <nav className="flex items-center gap-4 text-sm sm:gap-6">
              <Link
                href="/"
                className="text-gray-600 transition hover:text-black"
              >
                Home
              </Link>

              <Link
                href="/#prodotti"
                className="text-gray-600 transition hover:text-black"
              >
                Prodotti
              </Link>

              <Link
                href="/scontrini"
                className="text-gray-600 transition hover:text-black"
              >
                Scontrini
              </Link>

              {utente?.ruolo === "admin" && (
                <Link
                  href="/utenti"
                  className="text-gray-600 transition hover:text-black"
                >
                  Utenti
                </Link>
              )}

              <Link
                href="/nuovo-acquisto"
                className="rounded-xl bg-black px-4 py-2 font-semibold text-white"
              >
                + Nuovo acquisto
              </Link>

              {utente ? (
                <>
                  <span className="font-semibold text-gray-700">
                    {utente.nome}
                  </span>

                  <form action="/api/logout" method="POST">
                    <button
                      type="submit"
                      className="text-gray-500 transition hover:text-black"
                    >
                      Esci
                    </button>
                  </form>
                </>
              ) : (
                <Link
                  href="/login"
                  className="text-gray-600 transition hover:text-black"
                >
                  Accedi
                </Link>
              )}
            </nav>
          </div>
        </header>

        {children}
      </body>
    </html>
  );
}