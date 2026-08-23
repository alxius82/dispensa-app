import { eliminaSessione } from "@/lib/session";

export async function POST() {
  await eliminaSessione();

  return new Response(null, {
    status: 303,
    headers: {
      Location: "/login",
    },
  });
}