import { NextResponse } from "next/server";
import { checkLiveness } from "@hotel/shared";

export const dynamic = "force-dynamic";

/** Liveness para la sonda de salud de la plataforma (requisito 3.5). */
export async function GET(): Promise<NextResponse> {
  const res = await checkLiveness();
  return NextResponse.json(res, { status: 200 });
}
