create function reader_project() returns text
  language sql stable security definer set search_path = public
  as 'select project_id from readers where pid = pg_backend_pid()';
--> statement-breakpoint
alter table events enable row level security;
--> statement-breakpoint
alter table sessions enable row level security;
--> statement-breakpoint
alter table people enable row level security;
--> statement-breakpoint
alter table issues enable row level security;
--> statement-breakpoint
alter table releases enable row level security;
--> statement-breakpoint
create policy one_project on events for select using (project_id = (select reader_project()));
--> statement-breakpoint
create policy one_project on sessions for select using (project_id = (select reader_project()));
--> statement-breakpoint
create policy one_project on people for select using (project_id = (select reader_project()));
--> statement-breakpoint
create policy one_project on issues for select using (project_id = (select reader_project()));
--> statement-breakpoint
create policy one_project on releases for select using (project_id = (select reader_project()));
