-- A per-account server flag makes the welcome tour appear only once, even
-- after reinstalling the app or signing in on another device.
alter table public.user_preferences
  add column onboarding_completed_at timestamptz;
