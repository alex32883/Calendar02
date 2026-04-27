import { z } from "zod";

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const hm = /^\d{2}:\d{2}$/;

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(500),
    taskDate: ymd,
    taskTime: z.string().optional(),
  })
  .transform((data) => ({
    title: data.title,
    taskDate: data.taskDate,
    taskTime:
      data.taskTime && hm.test(data.taskTime) ? data.taskTime : null,
  }));

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(500).optional(),
    taskDate: ymd.optional(),
    taskTime: z.string().nullable().optional(),
  })
  .transform((data) => {
    const out: {
      title?: string;
      taskDate?: string;
      taskTime?: string | null;
    } = {};
    if (data.title !== undefined) out.title = data.title;
    if (data.taskDate !== undefined) out.taskDate = data.taskDate;
    if (data.taskTime !== undefined) {
      out.taskTime =
        data.taskTime === null || data.taskTime === ""
          ? null
          : hm.test(data.taskTime)
            ? data.taskTime
            : undefined;
    }
    return out;
  })
  .refine(
    (o) =>
      o.title !== undefined ||
      o.taskDate !== undefined ||
      o.taskTime !== undefined,
    { message: "Provide at least one field" },
  );

export const listTasksQuerySchema = z.object({
  from: ymd,
  to: ymd,
});
