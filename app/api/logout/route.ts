import { eliminaSessione } from "@/lib/session";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  await eliminaSessione();

  return NextResponse.redirect(
    new URL("/login", request.url)
  );
}