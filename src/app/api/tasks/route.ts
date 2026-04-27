import { and, asc, between } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import { createTaskSchema, listTasksQuerySchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = listTasksQuerySchema.safeParse({
      from: searchParams.get("from") ?? "",
      to: searchParams.get("to") ?? "",
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const { from, to } = parsed.data;
    const db = await getDb();
    const rows = await db
      .select()
      .from(tasks)
      .where(and(between(tasks.taskDate, from, to)))
      .orderBy(asc(tasks.taskDate), asc(tasks.taskTime), asc(tasks.createdAt));

    return NextResponse.json({
      tasks: rows.map((t) => ({
        id: t.id,
        title: t.title,
        taskDate: t.taskDate,
        taskTime: t.taskTime,
        createdAt: t.createdAt,
      })),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const { title, taskDate, taskTime } = parsed.data;
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const db = await getDb();
    const timeValue = taskTime ?? null;
    await db.insert(tasks).values({
      id,
      title,
      taskDate,
      taskTime: timeValue,
      createdAt,
    });
    return NextResponse.json(
      {
        task: {
          id,
          title,
          taskDate,
          taskTime: timeValue,
          createdAt,
        },
      },
      { status: 201 },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
