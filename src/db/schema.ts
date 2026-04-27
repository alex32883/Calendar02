import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    taskDate: text("task_date").notNull(),
    taskTime: text("task_time"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("tasks_task_date_idx").on(table.taskDate)],
);

export type TaskRow = typeof tasks.$inferSelect;
export type NewTaskRow = typeof tasks.$inferInsert;
