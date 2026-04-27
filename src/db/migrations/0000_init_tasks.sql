CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`task_date` text NOT NULL,
	`task_time` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tasks_task_date_idx` ON `tasks` (`task_date`);