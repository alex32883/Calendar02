import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import { updateTaskSchema } from "@/lib/validators";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const patch = parsed.data;
    const updates: Partial<{
      title: string;
      taskDate: string;
      taskTime: string | null;
    }> = {};
    if (patch.title !== undefined) updates.title = patch.title;
    if (patch.taskDate !== undefined) updates.taskDate = patch.taskDate;
    if (patch.taskTime !== undefined) updates.taskTime = patch.taskTime;
    const db = await getDb();
    await db.update(tasks).set(updates).where(eq(tasks.id, id));
    const [row] = await db.select().from(tasks).where(eq(tasks.id, id));
    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({
      task: {
        id: row.id,
        title: row.title,
        taskDate: row.taskDate,
        taskTime: row.taskTime,
        createdAt: row.createdAt,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const db = await getDb();
    await db.delete(tasks).where(eq(tasks.id, id));
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
