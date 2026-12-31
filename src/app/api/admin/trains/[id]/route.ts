import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb, logAudit } from "@/lib/db/sqlite";
import { AdminTrainUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = AdminTrainUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const db = getDb();
  const updates: string[] = [];
  const vals: Array<string | number> = [];

  if (parsed.data.name !== undefined) {
    updates.push("name = ?");
    vals.push(parsed.data.name);
  }
  if (parsed.data.maxSpeedKmph !== undefined) {
    updates.push("max_speed_kmph = ?");
    vals.push(parsed.data.maxSpeedKmph);
  }
  if (parsed.data.isActive !== undefined) {
    updates.push("is_active = ?");
    vals.push(parsed.data.isActive ? 1 : 0);
  }
  if (parsed.data.description !== undefined) {
    updates.push("description = ?");
    vals.push(parsed.data.description);
  }
  if (updates.length === 0) {
    return NextResponse.json({ error: "No fields provided" }, { status: 400 });
  }

  vals.push(id);
  const res = db.prepare(`UPDATE trains SET ${updates.join(", ")} WHERE id = ? OR train_number = ?`).run(...vals, id);
  if (Number(res.changes) === 0) {
    return NextResponse.json({ error: "Train not found" }, { status: 404 });
  }

  logAudit(user.email, "TRAIN_UPDATED", "train", id, parsed.data);
  return NextResponse.json({ ok: true });
}
