export const TABLES = `events: everything that happened
  person_id, visit_id (one page load), at timestamptz, name, path, seconds, properties jsonb,
  issue_id (errors only), identity ('day' = a visitor known for one day, 'device', 'user' = signed in),
  traffic ('real', 'bot', 'development'), source, campaign, country, browser, os, device, version
sessions: one visit per row, made from events
  person_id, started_at, ended_at, seconds (in sight), views, actions, errors, pages text[],
  entry_page, exit_page, identity, traffic, source, campaign, country, browser, os, device, version
people: signed-in people
  id (= person_id), properties jsonb, updated_at
issues: different errors
  id, type, message, location jsonb, status, resolved_in, first_seen_at, last_seen_at, first_version, last_version
releases: version, first_seen_at
Only this project's rows are visible. The other tools count only traffic = 'real'.`
