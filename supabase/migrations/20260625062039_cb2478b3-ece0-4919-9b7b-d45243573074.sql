
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TYPE public.match_stage AS ENUM ('group', 'r32', 'r16', 'qf', 'sf', 'third', 'final');
CREATE TYPE public.match_status AS ENUM ('scheduled', 'live', 'finished');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  country_code TEXT,
  favorite_team_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_public_read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_self_insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_roles_self_read" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- ============ TEAMS ============
CREATE TABLE public.teams (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  group_letter TEXT,
  fifa_rank INT,
  confederation TEXT
);
GRANT SELECT ON public.teams TO anon, authenticated;
GRANT ALL ON public.teams TO service_role;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "teams_public_read" ON public.teams FOR SELECT USING (true);
CREATE POLICY "teams_admin_write" ON public.teams FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ MATCHES ============
CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_number INT UNIQUE NOT NULL,
  stage public.match_stage NOT NULL,
  group_letter TEXT,
  kickoff_at TIMESTAMPTZ NOT NULL,
  venue TEXT NOT NULL,
  city TEXT NOT NULL,
  home_team_code TEXT REFERENCES public.teams(code),
  away_team_code TEXT REFERENCES public.teams(code),
  home_label TEXT,
  away_label TEXT,
  home_score INT,
  away_score INT,
  status public.match_status NOT NULL DEFAULT 'scheduled',
  hls_url TEXT,
  is_on_air BOOLEAN NOT NULL DEFAULT false,
  preview_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX matches_kickoff_idx ON public.matches(kickoff_at);
CREATE INDEX matches_status_idx ON public.matches(status);
GRANT SELECT ON public.matches TO anon, authenticated;
GRANT ALL ON public.matches TO service_role;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "matches_public_read" ON public.matches FOR SELECT USING (true);
CREATE POLICY "matches_admin_write" ON public.matches FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ PREDICTIONS ============
CREATE TABLE public.predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  home_score INT NOT NULL,
  away_score INT NOT NULL,
  points_awarded INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, match_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.predictions TO authenticated;
GRANT SELECT ON public.predictions TO anon;
GRANT ALL ON public.predictions TO service_role;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "predictions_public_read" ON public.predictions FOR SELECT USING (true);
CREATE POLICY "predictions_self_write" ON public.predictions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============ REMINDERS ============
CREATE TABLE public.match_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, match_id)
);
GRANT SELECT, INSERT, DELETE ON public.match_reminders TO authenticated;
GRANT ALL ON public.match_reminders TO service_role;
ALTER TABLE public.match_reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reminders_self" ON public.match_reminders FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============ AUTO PROFILE ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1) || '_' || substr(NEW.id::text, 1, 6)))
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ UPDATED_AT TRIGGER ============
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER touch_matches BEFORE UPDATE ON public.matches FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_predictions BEFORE UPDATE ON public.predictions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ SEED TEAMS (48 WC 2026 qualified/projected) ============
INSERT INTO public.teams(code, name, group_letter, fifa_rank, confederation) VALUES
('mex','Mexico','A',16,'CONCACAF'),('can','Canada','A',32,'CONCACAF'),('usa','United States','A',13,'CONCACAF'),
('ecu','Ecuador','A',24,'CONMEBOL'),('arg','Argentina','B',1,'CONMEBOL'),('bra','Brazil','C',5,'CONMEBOL'),
('uru','Uruguay','C',15,'CONMEBOL'),('col','Colombia','D',12,'CONMEBOL'),('par','Paraguay','D',38,'CONMEBOL'),
('fra','France','E',2,'UEFA'),('eng','England','E',4,'UEFA'),('esp','Spain','F',3,'UEFA'),
('ger','Germany','F',9,'UEFA'),('por','Portugal','G',7,'UEFA'),('ned','Netherlands','G',6,'UEFA'),
('bel','Belgium','H',8,'UEFA'),('ita','Italy','H',10,'UEFA'),('cro','Croatia','I',11,'UEFA'),
('sui','Switzerland','I',19,'UEFA'),('aut','Austria','J',22,'UEFA'),('den','Denmark','J',20,'UEFA'),
('nor','Norway','K',33,'UEFA'),('pol','Poland','K',28,'UEFA'),('tur','Turkey','L',27,'UEFA'),
('mar','Morocco','B',14,'CAF'),('sen','Senegal','D',18,'CAF'),('alg','Algeria','F',36,'CAF'),
('egy','Egypt','G',34,'CAF'),('nga','Nigeria','H',40,'CAF'),('civ','Ivory Coast','I',42,'CAF'),
('tun','Tunisia','J',41,'CAF'),('cmr','Cameroon','K',47,'CAF'),('jpn','Japan','B',17,'AFC'),
('kor','South Korea','C',23,'AFC'),('irn','Iran','E',21,'AFC'),('aus','Australia','L',26,'AFC'),
('sau','Saudi Arabia','L',55,'AFC'),('uzb','Uzbekistan','F',60,'AFC'),('qat','Qatar','C',58,'AFC'),
('jor','Jordan','G',71,'AFC'),('nzl','New Zealand','I',86,'OFC'),('crc','Costa Rica','B',54,'CONCACAF'),
('pan','Panama','J',39,'CONCACAF'),('hai','Haiti','K',83,'CONCACAF'),('jam','Jamaica','L',64,'CONCACAF'),
('cpv','Cape Verde','A',66,'CAF'),('gha','Ghana','D',76,'CAF'),('rsa','South Africa','E',57,'CAF');

-- ============ SEED MATCHES (sample 24 group matches across all 12 groups + key knockouts) ============
-- Opening match June 11, 2026 at Estadio Azteca; final July 19, 2026 at MetLife Stadium
INSERT INTO public.matches(match_number, stage, group_letter, kickoff_at, venue, city, home_team_code, away_team_code, status, preview_text) VALUES
(1, 'group', 'A', '2026-06-11 20:00:00+00', 'Estadio Azteca', 'Mexico City', 'mex', 'cpv', 'scheduled', 'Opening match of the tournament. Mexico kicks off WC 2026 at the iconic Azteca.'),
(2, 'group', 'A', '2026-06-12 18:00:00+00', 'BMO Field', 'Toronto', 'can', 'ecu', 'scheduled', 'Co-host Canada opens its campaign against South America''s Ecuador.'),
(3, 'group', 'A', '2026-06-12 21:00:00+00', 'SoFi Stadium', 'Los Angeles', 'usa', 'mex', 'scheduled', 'Group A clash with massive co-host implications.'),
(4, 'group', 'B', '2026-06-13 18:00:00+00', 'MetLife Stadium', 'New York', 'arg', 'mar', 'scheduled', 'Defending champions Argentina face dark horses Morocco.'),
(5, 'group', 'B', '2026-06-13 21:00:00+00', 'AT&T Stadium', 'Dallas', 'jpn', 'crc', 'scheduled', 'Japan looks to make a deep run after their 2022 heroics.'),
(6, 'group', 'C', '2026-06-14 18:00:00+00', 'Mercedes-Benz Stadium', 'Atlanta', 'bra', 'kor', 'scheduled', 'Brazil begins its quest for a sixth star.'),
(7, 'group', 'C', '2026-06-14 21:00:00+00', 'Lincoln Financial Field', 'Philadelphia', 'uru', 'qat', 'scheduled', 'Uruguay opens against 2022 hosts Qatar.'),
(8, 'group', 'D', '2026-06-15 18:00:00+00', 'NRG Stadium', 'Houston', 'col', 'gha', 'scheduled', 'Colombia begins after a strong Copa America campaign.'),
(9, 'group', 'D', '2026-06-15 21:00:00+00', 'Estadio Akron', 'Guadalajara', 'par', 'sen', 'scheduled', 'Paraguay vs Senegal in a tight Group D.'),
(10, 'group', 'E', '2026-06-16 18:00:00+00', 'Lumen Field', 'Seattle', 'fra', 'rsa', 'scheduled', 'Mbappé and France open against South Africa.'),
(11, 'group', 'E', '2026-06-16 21:00:00+00', 'Levi''s Stadium', 'San Francisco', 'eng', 'irn', 'scheduled', 'England begin their World Cup campaign.'),
(12, 'group', 'F', '2026-06-17 18:00:00+00', 'Hard Rock Stadium', 'Miami', 'esp', 'alg', 'scheduled', 'Euro 2024 winners Spain begin their tournament.'),
(13, 'group', 'F', '2026-06-17 21:00:00+00', 'Arrowhead Stadium', 'Kansas City', 'ger', 'uzb', 'scheduled', 'Germany seek redemption after group-stage exits.'),
(14, 'group', 'G', '2026-06-18 18:00:00+00', 'Estadio BBVA', 'Monterrey', 'por', 'egy', 'scheduled', 'Ronaldo''s last World Cup begins.'),
(15, 'group', 'G', '2026-06-18 21:00:00+00', 'Gillette Stadium', 'Boston', 'ned', 'jor', 'scheduled', 'Netherlands open against debutants Jordan.'),
(16, 'group', 'H', '2026-06-19 18:00:00+00', 'Lincoln Financial Field', 'Philadelphia', 'bel', 'nga', 'scheduled', 'Belgium''s golden generation looks for one more push.'),
(17, 'group', 'H', '2026-06-19 21:00:00+00', 'MetLife Stadium', 'New York', 'ita', 'tun', 'scheduled', 'Italy return to the World Cup after a long absence.'),
(18, 'group', 'I', '2026-06-20 18:00:00+00', 'BC Place', 'Vancouver', 'cro', 'civ', 'scheduled', 'Modrić''s farewell tour begins.'),
(19, 'group', 'I', '2026-06-20 21:00:00+00', 'BMO Field', 'Toronto', 'sui', 'nzl', 'scheduled', 'Switzerland favored against New Zealand.'),
(20, 'group', 'J', '2026-06-21 18:00:00+00', 'Mercedes-Benz Stadium', 'Atlanta', 'aut', 'pan', 'scheduled', 'Austria''s in-form generation opens up.'),
(21, 'group', 'J', '2026-06-21 21:00:00+00', 'NRG Stadium', 'Houston', 'den', 'tun', 'scheduled', 'Denmark vs Tunisia in a tight matchup.'),
(22, 'group', 'K', '2026-06-22 18:00:00+00', 'Estadio Azteca', 'Mexico City', 'nor', 'hai', 'scheduled', 'Haaland''s first World Cup opens vs Haiti.'),
(23, 'group', 'K', '2026-06-22 21:00:00+00', 'AT&T Stadium', 'Dallas', 'pol', 'cmr', 'scheduled', 'Lewandowski leads Poland out.'),
(24, 'group', 'L', '2026-06-23 18:00:00+00', 'SoFi Stadium', 'Los Angeles', 'tur', 'jam', 'scheduled', 'Turkey return to the World Cup after over two decades.'),
(25, 'group', 'L', '2026-06-23 21:00:00+00', 'Hard Rock Stadium', 'Miami', 'aus', 'sau', 'scheduled', 'AFC clash between Australia and Saudi Arabia.'),
-- Knockout placeholders
(97, 'qf', NULL, '2026-07-09 21:00:00+00', 'AT&T Stadium', 'Dallas', NULL, NULL, 'scheduled', 'Quarterfinal: Winners of Round of 16 ties.'),
(98, 'qf', NULL, '2026-07-10 21:00:00+00', 'Mercedes-Benz Stadium', 'Atlanta', NULL, NULL, 'scheduled', 'Quarterfinal matchup.'),
(99, 'qf', NULL, '2026-07-11 18:00:00+00', 'Estadio Azteca', 'Mexico City', NULL, NULL, 'scheduled', 'Quarterfinal matchup.'),
(100, 'qf', NULL, '2026-07-11 21:00:00+00', 'MetLife Stadium', 'New York', NULL, NULL, 'scheduled', 'Quarterfinal matchup.'),
(101, 'sf', NULL, '2026-07-14 21:00:00+00', 'AT&T Stadium', 'Dallas', NULL, NULL, 'scheduled', 'Semifinal — one step from the final.'),
(102, 'sf', NULL, '2026-07-15 21:00:00+00', 'Mercedes-Benz Stadium', 'Atlanta', NULL, NULL, 'scheduled', 'Semifinal — one step from the final.'),
(103, 'third', NULL, '2026-07-18 18:00:00+00', 'Hard Rock Stadium', 'Miami', NULL, NULL, 'scheduled', 'Third-place playoff.'),
(104, 'final', NULL, '2026-07-19 19:00:00+00', 'MetLife Stadium', 'New York', NULL, NULL, 'scheduled', 'The 2026 FIFA World Cup Final.');

UPDATE public.matches SET home_label = 'TBD', away_label = 'TBD' WHERE home_team_code IS NULL;
