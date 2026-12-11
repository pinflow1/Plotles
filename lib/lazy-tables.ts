import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function tableMissing(err: unknown): boolean {
  return !!err && typeof err === "object" && "code" in err && (err as { code?: string }).code === "P2021";
}

/**
 * A foreign key for a table created by hand. Safe to repeat: if the key is
 * already there, nothing happens.
 */
export function foreignKey(table: string, column: string, ref: string): string {
  return `DO $$ BEGIN
    ALTER TABLE "${table}" ADD CONSTRAINT "${table}_${column}_fkey" FOREIGN KEY ("${column}") REFERENCES "${ref}"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`;
}

/**
 * Runs a request that needs tables which may not exist yet (a new feature's
 * first use). If it fails because a table is missing, the statements (all safe
 * to repeat) create what is missing and the request runs once more. Callers
 * have already checked who is asking, so only a signed-in person can set this
 * off, and the attempt that failed wrote nothing.
 */
export async function withLazyTables(statements: string[], run: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await run();
  } catch (err) {
    if (!tableMissing(err)) throw err;
  }
  try {
    for (const sql of statements) await prisma.$executeRawUnsafe(sql);
  } catch (err) {
    const why = err instanceof Error ? err.message : "unknown error";
    return NextResponse.json({ error: `This could not be set up yet: ${why}` }, { status: 503 });
  }
  return run();
}
