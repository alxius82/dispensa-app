export default function LoginPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-md">
        <h1 className="text-3xl font-bold">Accedi a Dispensa</h1>

        <p className="mt-2 text-gray-600">
          Inserisci email e password.
        </p>

        <form
          action="/api/login"
          method="POST"
          className="mt-8 space-y-5 rounded-2xl border bg-white p-6"
        >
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
              Password
            </label>

            <input
              type="password"
              name="password"
              required
              className="w-full rounded-xl border p-3"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-black px-5 py-3 font-semibold text-white"
          >
            Accedi
          </button>
        </form>
      </div>
    </main>
  );
}