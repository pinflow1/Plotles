import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminUserId } from "@/lib/admin";

// TEMPORARY, ONE-TIME USE — same idea as bootstrap-db through -v9.
// Adds what Notes needs:
//   "Note" — a note on a chapter, private to its writer unless shared
// It only adds a new table, so it is safe to run before or after the code that
// uses it is deployed, and safe to run twice. Delete this file once it has run
// successfully.
//
// Visit: /api/bootstrap-db-v10 while signed in as the moderator account (the
// one named in ADMIN_EMAILS). The ?secret=<your JWT_SECRET value> way from the
// earlier versions also works, but it leaves the secret in your browser
// history, so signing in is better.

function fk(table: string, column: string, ref: string) {
  return `DO $$ BEGIN
    ALTER TABLE "${table}" ADD CONSTRAINT "${table}_${column}_fkey" FOREIGN KEY ("${column}") REFERENCES "${ref}"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`;
}

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "Note" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "quote" TEXT,
    "shared" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "Note_chapterId_shared_idx" ON "Note"("chapterId", "shared")`,
  `CREATE INDEX IF NOT EXISTS "Note_authorId_idx" ON "Note"("authorId")`,
  fk("Note", "projectId", "Project"),
  fk("Note", "chapterId", "Chapter"),
  fk("Note", "authorId", "User"),
];

// What must exist afterwards. The route checks this itself so the output
// says "ok" or names exactly what is missing.
const EXPECTED = ["table:Note", "fk:Note_projectId_fkey", "fk:Note_chapterId_fkey", "fk:Note_authorId_fkey"];

const FK_NAMES = EXPECTED.filter((n) => n.startsWith("fk:"))
  .map((n) => `'${n.slice(3)}'`)
  .join(", ");

const CHECK_SQL = `
  SELECT 'table:' || table_name::text AS name FROM information_schema.tables
    WHERE table_schema = current_schema() AND table_name = 'Note'
  UNION ALL
  SELECT 'fk:' || conname::text FROM pg_constraint
    WHERE contype = 'f' AND conname IN (${FK_NAMES})
`;

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  const bySecret = !!secret && secret === process.env.JWT_SECRET;
  if (!bySecret && !(await getAdminUserId())) {
    return NextResponse.json({ error: "Sign in as the moderator account first, then open this address again." }, { status: 401 });
  }

  const done: string[] = [];
  try {
    for (const sql of STATEMENTS) {
      await prisma.$executeRawUnsafe(sql);
      done.push(sql.trim().slice(0, 60).replace(/\s+/g, " ") + "…");
    }

    const found = await prisma.$queryRawUnsafe<{ name: string }[]>(CHECK_SQL);
    const have = found.map((r) => r.name);
    const missing = EXPECTED.filter((n) => !have.includes(n));

    if (missing.length > 0) {
      return NextResponse.json(
        { ok: false, message: "Something is missing — send this output back.", missing, completed: done },
        { status: 500 }
      );
    }
    return NextResponse.json({
      ok: true,
      message: "Migration complete. Delete this route now.",
      statementsRun: done.length,
      missing,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err), completed: done },
      { status: 500 }
    );
  }
}
