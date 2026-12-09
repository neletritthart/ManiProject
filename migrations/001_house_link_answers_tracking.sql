-- ============================================================
-- Migration 001: house linked to the account, quick answers, usage tracking
--
-- Run ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- It can be run again safely (every step is idempotent).
-- Run it BEFORE deploying the matching version of the site:
-- sign-ups now rely on the trigger below to create the profile.
-- ============================================================

-- ── 1. profiles: house as a real link, admin flag ───────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS house_id BIGINT REFERENCES houses(id);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;
-- The old text column stays for now (kept in sync by the app); drop it once everything works:
--   ALTER TABLE profiles DROP COLUMN house;
ALTER TABLE profiles ALTER COLUMN house DROP NOT NULL;

UPDATE profiles p SET house_id = h.id
  FROM houses h WHERE h.name = p.house AND p.house_id IS NULL;

-- Accounts created before this fix may have no profile at all (the old sign-up
-- could not write it before the email was confirmed). They get one without a house;
-- the site asks them to choose it on their next visit.
INSERT INTO profiles (id, name)
  SELECT u.id, split_part(u.email, '@', 1) FROM auth.users u
  WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = u.id);

-- A user may change their own name and house, but never promote themselves to admin.
REVOKE INSERT, UPDATE ON profiles FROM authenticated, anon;
GRANT  INSERT (id, name, house_id, house) ON profiles TO authenticated;
GRANT  UPDATE (name, house_id, house)     ON profiles TO authenticated;

-- The profile is created in the database at sign-up, even before the email is confirmed.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE hid BIGINT;
BEGIN
  SELECT id INTO hid FROM houses WHERE name = NEW.raw_user_meta_data->>'house';
  INSERT INTO profiles (id, name, house_id, house)
  VALUES (NEW.id,
          COALESCE(NULLIF(NEW.raw_user_meta_data->>'name', ''), split_part(NEW.email, '@', 1)),
          hid,
          NEW.raw_user_meta_data->>'house')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Used by the policies below (SECURITY DEFINER avoids a loop through profiles' own policies)
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT is_admin FROM profiles WHERE id = auth.uid()), FALSE)
$$;

-- ── 2. quick answers (same for every house for now; house_id allows house-specific ones later) ─
CREATE TABLE IF NOT EXISTS quick_answers (
  id          BIGSERIAL PRIMARY KEY,
  topic       TEXT    NOT NULL,                -- contact key: maintenance, it, admin, reception, director, housekeeping
  question    TEXT    NOT NULL,
  answer      TEXT    NOT NULL,
  keywords    TEXT[]  NOT NULL DEFAULT '{}',   -- words that make it appear in the search suggestions
  house_id    BIGINT  REFERENCES houses(id),   -- NULL = every house
  position    INT     NOT NULL DEFAULT 0,
  provisional BOOLEAN NOT NULL DEFAULT TRUE,   -- TRUE until the CIUP teams have supplied/approved the text
  published   BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE quick_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS quick_answers_select ON quick_answers;
CREATE POLICY quick_answers_select ON quick_answers FOR SELECT USING (published OR public.is_admin());
DROP POLICY IF EXISTS quick_answers_admin_write ON quick_answers;
CREATE POLICY quick_answers_admin_write ON quick_answers FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Generic placeholder answers (only inserted into an empty table)
INSERT INTO quick_answers (topic, question, answer, keywords, position)
SELECT * FROM (VALUES
  ('maintenance', 'My radiator is cold. What should I check first?',
   'Check that the valve at the bottom of the radiator is fully open. If it is still cold, report it to the maintenance team.',
   ARRAY['heat','radiator','cold','warm','heating'], 1),
  ('maintenance', 'There is no hot water in the shower',
   'Run the water for a few minutes, then try again. If it stays cold, contact the maintenance team.',
   ARRAY['hot water','shower','no hot water','cold water'], 2),
  ('maintenance', 'Something is broken or leaking in my room',
   'Do not try to repair it yourself. Note what is broken and where, take a photo if you can, and send it to the maintenance team.',
   ARRAY['broken','leak','repair','plumbing','electric'], 3),
  ('it', 'I can''t connect to the wifi',
   'Check that you are using the correct network name and password. If the problem continues, contact IT support.',
   ARRAY['wifi','internet','connection','password','network','connect'], 1),
  ('it', 'My internet is slow or keeps dropping',
   'Restart your device and move closer to the access point if you can. If it keeps happening, tell IT support which room you are in.',
   ARRAY['slow','dropping','signal','router','ethernet'], 2),
  ('admin', 'I haven''t received my rent invoice',
   'Contact the house administration by email, or visit the office during opening hours.',
   ARRAY['rent','payment','invoice','bank','transfer','charge'], 1),
  ('admin', 'I would like to extend my stay or change room',
   'Send a request to the house administration as early as possible, with your name, room number and the dates you need.',
   ARRAY['extend','extension','room change','move room','contract'], 2),
  ('reception', 'I am locked out of my room',
   'Go to reception right away. Outside opening hours, use the emergency contacts shown at the top of the page.',
   ARRAY['locked','locked out','key','badge','access','door'], 1),
  ('reception', 'I am waiting for a package',
   'Parcels are kept at reception. Bring an ID when you collect it, during opening hours.',
   ARRAY['package','parcel','mail','post','delivery'], 2),
  ('director', 'My neighbours are making too much noise',
   'If it is safe to do so, speak to them directly first. If the problem continues, contact the house director.',
   ARRAY['noise','loud','neighbour','music','party','disturb'], 1),
  ('housekeeping', 'The kitchen or a shared space needs cleaning',
   'Tell housekeeping which shared space it is and when you noticed it, so they can plan a visit.',
   ARRAY['clean','kitchen','dirty','trash','rubbish'], 1)
) AS v(topic, question, answer, keywords, position)
WHERE NOT EXISTS (SELECT 1 FROM quick_answers);

-- ── 3. usage tracking (read by admins only; no email, no user id) ─
CREATE TABLE IF NOT EXISTS search_events (
  id         BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  event      TEXT NOT NULL CHECK (event IN
             ('search','answer_open','answer_helpful','answer_not_helpful',
              'contacts_view','contact_click','other_house','more_contacts')),
  query      TEXT CHECK (char_length(query) <= 200),
  topic      TEXT,
  qa_id      TEXT,
  house_id   BIGINT,
  meta       JSONB
);
CREATE INDEX IF NOT EXISTS search_events_created_idx ON search_events (created_at DESC);
ALTER TABLE search_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS search_events_insert ON search_events;
CREATE POLICY search_events_insert ON search_events FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS search_events_admin_select ON search_events;
CREATE POLICY search_events_admin_select ON search_events FOR SELECT USING (public.is_admin());

GRANT INSERT ON search_events TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE search_events_id_seq TO authenticated;

-- ── 4. Make yourself admin (replace the email, run once) ────────
-- UPDATE profiles SET is_admin = TRUE
--   WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
