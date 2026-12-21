import { db, ensureScoresTable } from "@/db";
import { scores } from "@/db/schema";
import { desc } from "drizzle-orm";
import { cookies } from "next/headers";
export async function GET() {
  await ensureScoresTable();
  return Response.json(
    await db
      .select({ name: scores.name, stars: scores.stars, level: scores.level })
      .from(scores)
      .orderBy(desc(scores.stars), desc(scores.level))
      .limit(50),
  );
}
export async function POST(req: Request) {
  await ensureScoresTable();
  let payload: unknown;
  try { payload = await req.json(); } catch { return new Response(null, { status: 400 }); }
  const { name, stars, level } = (payload ?? {}) as {
    name?: unknown;
    stars?: unknown;
    level?: unknown;
  };
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim().length > 16 ||
    typeof level !== "number" ||
    !Number.isInteger(level) ||
    level < 1 ||
    level > 100 ||
    typeof stars !== "number" ||
    !Number.isInteger(stars) ||
    stars < level ||
    stars > level * 3
  ) {
    return new Response(null, { status: 400 });
  }
  const jar = await cookies();
  let id = jar.get("racer")?.value;
  if (!id || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(id)) {
    id = crypto.randomUUID();
    jar.set("racer", id, {
      httpOnly: true,
      sameSite: "strict",
      maxAge: 31536000,
      path: "/",
    });
  }
  await db
    .insert(scores)
    .values({ id, name: name.trim(), level, stars })
    .onConflictDoUpdate({ target: scores.id, set: { name: name.trim(), stars, level } });
  return Response.json({ ok: true });
}
