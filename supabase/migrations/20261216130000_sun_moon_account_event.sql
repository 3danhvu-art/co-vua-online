-- Real event machinery (disabled by default; this migration does not launch a season).
-- One source of truth for balances and prizes. No purchase, Wpoint, wallet top-up,
-- payment provider, client score, client timestamp, or client-selected random roll.
begin;
create schema sun_moon_private;
revoke all on schema sun_moon_private from public, anon, authenticated, service_role;

create table sun_moon_private.seasons (
  id text primary key,
  current boolean not null default false,
  enabled boolean not null default false,
  tester_gate boolean not null default false, -- private staging rehearsals only
  puzzle_version text not null,
  starts_at timestamptz,
  earn_ends_at timestamptz,
  spend_ends_at timestamptz,
  marks_per_solve integer not null check(marks_per_solve between 1 and 1000),
  marks_per_star integer not null check(marks_per_star between 1 and 1000),
  points_per_solve integer not null check(points_per_solve between 1 and 1000),
  points_per_online integer not null check(points_per_online between 1 and 1000),
  marks_per_online integer not null check(marks_per_online between 1 and 1000),
  online_daily_limit integer not null check(online_daily_limit between 1 and 20),
  online_min_plies integer not null check(online_min_plies between 16 and 200),
  guarantee_points integer not null check(guarantee_points between 1 and 10000),
  guarantee_frame text not null check(guarantee_frame='event-sun-moon'),
  free_star boolean not null default true,
  soft_start integer not null default 60 check(soft_start between 2 and 200),
  hard_pull integer not null default 70 check(hard_pull between 2 and 200),
  pity_step_bp integer not null default 100 check(pity_step_bp between 0 and 5000),
  check(soft_start<=hard_pull),
  check(guarantee_points <= 40*points_per_solve),
  check(guarantee_points <= 15*online_daily_limit*points_per_online),
  check(not enabled or (starts_at is not null and earn_ends_at is not null and spend_ends_at is not null and
    earn_ends_at > starts_at and earn_ends_at-starts_at <= interval '720 hours' and
    spend_ends_at-earn_ends_at = interval '24 hours'))
);
create unique index sun_moon_current_season on sun_moon_private.seasons (current) where current;

create table sun_moon_private.testers (
  season text not null references sun_moon_private.seasons(id),
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key(season,user_id)
);

create function sun_moon_private.can_access(s sun_moon_private.seasons,u uuid)
returns boolean language sql stable set search_path='' as $$
  select not s.tester_gate or (u is not null and exists
    (select 1 from sun_moon_private.testers t where (t.season,t.user_id)=(s.id,u)))
$$;

create table sun_moon_private.puzzles (
  version text not null, id text not null, banner text not null check(banner in ('sun','moon')),
  number integer not null check(number between 1 and 20), fen text not null, source_id text not null,
  line text[] not null check(cardinality(line) between 1 and 7 and cardinality(line)%2=1
    and array_position(line,null) is null and array_ndims(line)=1),
  primary key(version,id), unique(version,banner,number)
);

create table sun_moon_private.login_calendar (
  season text not null references sun_moon_private.seasons(id),
  step integer not null check(step between 1 and 30),
  sun_marks integer not null check(sun_marks between 0 and 1000), moon_marks integer not null check(moon_marks between 0 and 1000),
  sun_stars integer not null check(sun_stars between 0 and 30), moon_stars integer not null check(moon_stars between 0 and 30),
  primary key(season,step)
);
create table sun_moon_private.catalog (
  season text not null references sun_moon_private.seasons(id),
  item text not null,
  label text not null,
  kind text not null check(kind in ('frame','skin','marks','chest','keepsake')),
  target text,
  amount integer not null default 0,
  duplicate_marks integer not null default 0 check(duplicate_marks between 0 and 1000),
  primary key(season,item),
  check ((kind='frame' and target in ('event-sun-moon','event-sun','event-moon'))
    or (kind='skin' and target in ('sun-moon-day-prize','sun-moon-night-prize'))
    or (kind='marks' and target is null and amount between 1 and 1000)
    or (kind in ('chest','keepsake') and target is null))
);
create table sun_moon_private.draw_pool (
  season text not null,
  banner text not null check(banner in ('sun','moon')),
  item text not null,
  weight_bp integer not null check(weight_bp between 1 and 10000),
  jackpot boolean not null default false,
  funds_pity boolean not null default false,
  primary key(season,banner,item),
  foreign key(season,item) references sun_moon_private.catalog(season,item),
  check(not (jackpot and funds_pity))
);
create unique index sun_moon_jackpot on sun_moon_private.draw_pool(season,banner) where jackpot;
create unique index sun_moon_pity_fund on sun_moon_private.draw_pool(season,banner) where funds_pity;

create table sun_moon_private.chest_pool (
  season text not null, chest text not null, item text not null,
  weight_bp integer not null check(weight_bp between 1 and 10000),
  primary key(season,chest,item),
  foreign key(season,chest) references sun_moon_private.catalog(season,item),
  foreign key(season,item) references sun_moon_private.catalog(season,item),
  check (chest<>item)
);
create table sun_moon_private.shop (
  season text not null, banner text not null check(banner in ('sun','moon')), item text not null,
  cost_marks integer not null check(cost_marks between 1 and 10000),
  primary key(season,banner,item),
  foreign key(season,item) references sun_moon_private.catalog(season,item)
);
create table sun_moon_private.accounts (
  season text not null references sun_moon_private.seasons(id), user_id uuid not null references public.profiles(id) on delete cascade,
  activity integer not null default 0 check(activity>=0), main_prize boolean not null default false,
  free_claimed boolean not null default false,
  primary key(season,user_id)
);
create table sun_moon_private.wallets (
  season text not null, user_id uuid not null, banner text not null check(banner in ('sun','moon')),
  marks integer not null default 0 check(marks>=0), stars integer not null default 0 check(stars>=0),
  misses integer not null default 0 check(misses between 0 and 199), pulls integer not null default 0 check(pulls>=0),
  primary key(season,user_id,banner),
  foreign key(season,user_id) references sun_moon_private.accounts(season,user_id) on delete cascade
);
create table sun_moon_private.logins (
  season text not null, user_id uuid not null, day date not null,
  primary key(season,user_id,day),
  foreign key(season,user_id) references sun_moon_private.accounts(season,user_id) on delete cascade
);
create table sun_moon_private.solves (
  season text not null, user_id uuid not null, puzzle_id text not null,
  primary key(season,user_id,puzzle_id),
  foreign key(season,user_id) references sun_moon_private.accounts(season,user_id) on delete cascade
);
create table sun_moon_private.online_claims (
  season text not null, user_id uuid not null, game_id uuid not null references public.games(id) on delete cascade,
  opponent uuid not null, day date not null, banner text not null check(banner in ('sun','moon')),
  primary key(season,user_id,game_id), unique(season,user_id,opponent,day),
  foreign key(season,user_id) references sun_moon_private.accounts(season,user_id) on delete cascade
);
create index sun_moon_online_daily on sun_moon_private.online_claims(season,user_id,day);
create table sun_moon_private.inventory (
  season text not null, user_id uuid not null, banner text not null check(banner in ('sun','moon')),
  item text not null, count integer not null check(count>=0),
  primary key(season,user_id,banner,item),
  foreign key(season,user_id) references sun_moon_private.accounts(season,user_id) on delete cascade,
  foreign key(season,item) references sun_moon_private.catalog(season,item)
);
create table sun_moon_private.frames (
  user_id uuid not null references public.profiles(id) on delete cascade,
  frame text not null check(frame in ('event-sun-moon','event-sun','event-moon')),
  granted_at timestamptz not null default clock_timestamp(),
  primary key(user_id,frame)
);
create table sun_moon_private.requests (
  season text not null, user_id uuid not null, request_id uuid not null,
  payload jsonb not null, result jsonb not null,
  primary key(season,user_id,request_id),
  foreign key(season,user_id) references sun_moon_private.accounts(season,user_id) on delete cascade
);

-- Separate launch entitlements. Never use or modify the combined Shop SKU.
-- Set variants active only in the verified release/staging transaction.
insert into public.skins (id,base_theme,price_wp,source,rarity,active,sort) values
  ('sun-moon-day-prize','light',null,'event','legendary',false,71),
  ('sun-moon-night-prize','dark',null,'event','legendary',false,72);

-- Prepared values are provisional and inactive. Only a separate activation
-- transaction sets the approved schedule, catalogue, and enables this season.
insert into sun_moon_private.seasons (
  id,current,puzzle_version,marks_per_solve,marks_per_star,points_per_solve,
  points_per_online,marks_per_online,online_daily_limit,online_min_plies,guarantee_points,guarantee_frame)
values ('sm-launch-v1',true,'sm-v1',30,150,15,15,15,3,20,300,'event-sun-moon');

insert into sun_moon_private.puzzles (version, id, banner, number, fen, source_id, line) values
  ('sm-v1','sm-v1-sun-01','sun',1,'1r6/7p/p2bN1pk/1p1b4/1P6/P4R2/N5PP/7K w - - 0 34','0OYyD',array['f3h3']),
  ('sm-v1','sm-v1-sun-02','sun',2,'r1bqk2r/pp2bppp/4p1n1/2ppN3/2PP4/1P3Q2/P4PPP/RN2KB1R w KQkq - 2 11','7KjlW',array['f3f7']),
  ('sm-v1','sm-v1-sun-03','sun',3,'2r3rk/6pp/p6N/1pP2p2/1P5q/2R4P/P4PP1/6K1 w - - 0 35','1FrhY',array['h6f7']),
  ('sm-v1','sm-v1-sun-04','sun',4,'r1b2r1k/pp4pp/1q6/2Npp3/3n4/6P1/PPP3KP/R2Q1R2 w - - 2 19','3sE51',array['f1f8']),
  ('sm-v1','sm-v1-sun-05','sun',5,'4r2k/pp5p/6b1/2p1rpBp/2Bp4/8/PPP2PP1/2KR4 w - - 1 28','F7c6r',array['g5f6']),
  ('sm-v1','sm-v1-sun-06','sun',6,'2r1rbk1/pp1R3p/6p1/1P3p2/P1b1Np1n/5P1P/5KB1/1N5R w - - 0 32','4Gdlg',array['e4f6','g8h8','d7h7']),
  ('sm-v1','sm-v1-sun-07','sun',7,'1Q3b1r/3q1ppp/4pk2/3n4/P4P2/B3n3/P2RK1PP/8 w - - 7 23','EEa51',array['b8e5','f6g6','e5g5']),
  ('sm-v1','sm-v1-sun-08','sun',8,'rnb2rk1/6bR/2p3P1/p3p1N1/7Q/3qp3/PP3P2/R3K3 w Q - 0 22','9JT7B',array['h7h8','g7h8','h4h7']),
  ('sm-v1','sm-v1-sun-09','sun',9,'r2qkb1r/1p3ppp/p2p4/2pBN3/3nP3/3P3P/PPP2PP1/R1Bb1RK1 w kq - 0 12','5OQHU',array['d5f7','e8e7','c1g5']),
  ('sm-v1','sm-v1-sun-10','sun',10,'8/pp6/1kp1N1p1/1r5p/1QP1r2P/1KP5/8/8 w - - 5 35','1A94d',array['c4c5','b6a6','e6c7']),
  ('sm-v1','sm-v1-sun-11','sun',11,'2rb1rk1/1q3p1p/6p1/1pQ5/p7/5P2/PP3P1P/R1B1R1K1 w - - 1 25','6kooY',array['c5f8','g8f8','c1h6','f8g8','e1e8']),
  ('sm-v1','sm-v1-sun-12','sun',12,'1kr5/2p2p2/1pP1p3/R7/P1Q2b2/5P2/4KP2/2q5 w - - 1 44','AJLXl',array['a5a8','b8a8','c4a6','a8b8','a6b7']),
  ('sm-v1','sm-v1-sun-13','sun',13,'5k2/2pb1npp/1qr2p2/5P2/4Q3/1P1PR2P/6P1/7K w - - 1 31','6hoGQ',array['e4e7','f8g8','e7e8','d7e8','e3e8']),
  ('sm-v1','sm-v1-sun-14','sun',14,'rn5r/ppp3pp/2kbQn2/8/2N1p3/1P2B3/P1P2PPP/qN2K2R w K - 0 13','Ba42D',array['c4a5','c6b5','e6c4','b5a5','c4a4']),
  ('sm-v1','sm-v1-sun-15','sun',15,'1rb4r/pp1nN1pk/1b1pNn1p/5P2/3pP3/2P2R2/PP4PP/R1B3K1 w - - 0 19','0MAkP',array['e6g5','h6g5','f3h3','f6h5','h3h5']),
  ('sm-v1','sm-v1-sun-16','sun',16,'r3k2r/6pp/p1p2p2/2B1b3/8/3q4/Q6P/4R1K1 w kq - 0 35','7aEcv',array['a2e6','e8d8','c5b6','e5c7','e6e7','d8c8','e7c7']),
  ('sm-v1','sm-v1-sun-17','sun',17,'2k3rr/R1p5/1p2N3/3pPp1n/1P1P2qp/2P5/5Q1P/R6K w - - 1 33','2InZ4',array['a7c7','c8b8','a1a8','b8a8','f2a2','a8b8','a2a7']),
  ('sm-v1','sm-v1-sun-18','sun',18,'8/2R4p/pk2p1p1/4BpP1/P1p2P2/2Pr1rbK/6R1/8 w - - 8 43','8Zj02',array['g2b2','b6a5','c7c5','a5a4','b2b4','a4a3','c5a5']),
  ('sm-v1','sm-v1-sun-19','sun',19,'3r3k/pp1n1R2/2pQ2Bp/4q1p1/8/3P3P/P1P3P1/7K w - - 6 29','F89c1',array['f7h7','h8g8','g6f7','g8h7','d6g6','h7h8','g6h6']),
  ('sm-v1','sm-v1-sun-20','sun',20,'6r1/pb1N1pk1/1p2p2p/n1pp4/7P/qPP1P3/P1Q2P2/1K1R4 w - - 0 30','8qAtD',array['d1g1','g7h8','c2h7','h8h7','d7f6','h7h8','g1g8']),
  ('sm-v1','sm-v1-moon-01','moon',1,'r1bqkbnr/ppp1pBpp/2n5/4P3/3p4/8/PPPP1PPP/RNBQK1NR b KQkq - 0 4','2lCqY',array['e8f7']),
  ('sm-v1','sm-v1-moon-02','moon',2,'8/5pk1/p6p/2p4P/P1P5/8/1P1r2Q1/5K2 b - - 0 35','49PFQ',array['d2g2']),
  ('sm-v1','sm-v1-moon-03','moon',3,'r4rk1/4RBpp/p7/1p5q/3P2n1/6P1/P3QPP1/3R2K1 b - - 0 34','5isP0',array['f8f7']),
  ('sm-v1','sm-v1-moon-04','moon',4,'3r1nk1/R7/3p2R1/3K2Pp/1p5P/1P6/P7/8 b - - 0 48','7hmKT',array['f8g6']),
  ('sm-v1','sm-v1-moon-05','moon',5,'r3k1nr/p1pq2pp/4Rp2/N2p4/1b1P4/8/PPP2PPP/RNBQ2K1 b kq - 0 12','9Dgeq',array['d7e6']),
  ('sm-v1','sm-v1-moon-06','moon',6,'2Q4k/p3rr1p/1p1p1b2/3P4/2P5/4qP2/PP2B1P1/4RK1R b - - 6 31','8L1J7',array['e7e8','c8e8','e3e8']),
  ('sm-v1','sm-v1-moon-07','moon',7,'r2qkb1r/ppp2pp1/4b3/1Bn1P2p/4Q3/2P4P/PP1N1PP1/R1B1K2R b KQkq - 4 12','1Vx8F',array['c7c6','b5c6','b7c6']),
  ('sm-v1','sm-v1-moon-08','moon',8,'r2qk2r/p3p2p/1nQ2p1b/5bpP/2BP4/5N2/PP3PP1/R1B1K2R b KQkq - 0 15','1gJRw',array['f5d7','c6e4','b6c4']),
  ('sm-v1','sm-v1-moon-09','moon',9,'r1b5/ppp4p/2n3p1/1N1Q2k1/8/7P/P1q2P2/1R2KB1R b K - 0 27','BY0iA',array['c8f5','b5c7','c2b1']),
  ('sm-v1','sm-v1-moon-10','moon',10,'r3k2r/5BRp/1p6/p1p5/1P2pn2/P1P4P/5P1P/2R1K3 b kq - 0 20','BJmvB',array['e8f8','g7g4','f4d3']),
  ('sm-v1','sm-v1-moon-11','moon',11,'2Q5/5ppk/7p/1P6/P2PBq2/5P2/1r6/R4RbK b - - 2 37','6Weo2',array['g7g6','c8h3','b2h2','h1g1','h2h3']),
  ('sm-v1','sm-v1-moon-12','moon',12,'8/8/p1p1p2p/P2pP1k1/1P1P3P/6K1/8/8 b - - 0 50','4Hx7F',array['g5f5','g3f3','h6h5','f3e3','f5g4']),
  ('sm-v1','sm-v1-moon-13','moon',13,'4q3/p2n2k1/4Pr2/P5Q1/1ppP3P/5N2/1P4K1/5R2 b - - 2 37','1j1X5',array['f6g6','e6d7','g6g5','h4g5','e8d7']),
  ('sm-v1','sm-v1-moon-14','moon',14,'7r/2p2pk1/2p3p1/2P5/7q/P1Q1P3/5PP1/1R4K1 b - - 3 33','FFKVw',array['f7f6','f2f3','h4h1','g1f2','h1b1']),
  ('sm-v1','sm-v1-moon-15','moon',15,'2R5/4Q3/1p2pNpp/8/6kn/7q/1P3P2/6K1 b - - 1 41','4pmdt',array['g4f5','e7b7','h4f3','b7f3','h3f3']),
  ('sm-v1','sm-v1-moon-16','moon',16,'8/2bRk3/2Q1p3/2P2p1p/2P5/4PpqP/6P1/6K1 b - - 1 34','4PcUB',array['e7f6','c6f3','g3e1','f3f1','c7h2','g1h2','e1f1']),
  ('sm-v1','sm-v1-moon-17','moon',17,'8/8/p6k/1R6/1P5p/8/1r1BKP2/8 b - - 0 50','8vDYI',array['b2d2','e2d2','a6b5','d2e3','h6g5','e3f3','g5f5']),
  ('sm-v1','sm-v1-moon-18','moon',18,'r7/4p3/3ppkp1/q7/1p2P1PQ/1Pr2P2/2PR4/1K5R b - - 6 32','8LuRf',array['f6f7','h4h7','f7e8','h7h8','e8d7','h8a8','a5a8']),
  ('sm-v1','sm-v1-moon-19','moon',19,'4Rb2/p1kr1pp1/1q3r2/6Qp/2R5/1N6/PP3PPP/6K1 b - - 0 24','7FdOO',array['c7b7','c4d4','d7d4','b3d4','b6d4','g5b5','f6b6']),
  ('sm-v1','sm-v1-moon-20','moon',20,'2kr1r2/ppp3pp/7n/3p4/3P2B1/2P1q3/PP3RPP/R2Q2K1 b - - 2 18','49PUQ',array['c8b8','g4f3','h6g4','d1e2','e3f2','e2f2','g4f2']);

alter table public.profiles drop constraint profiles_frame_check;
alter table public.profiles add constraint profiles_frame_check check(frame in
  ('none','wood','silver','gold','ruby','neon','event-sun-moon','event-sun','event-moon'));

create or replace function public.set_profile_look(p_avatar text, p_frame text)
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode='42501'; end if;
  if p_frame in ('event-sun-moon','event-sun','event-moon') and not exists
     (select 1 from sun_moon_private.frames f where f.user_id=uid and f.frame=p_frame) then
    raise exception 'frame not owned' using errcode='42501';
  end if;
  update public.profiles set avatar=p_avatar,frame=p_frame where id=uid;
end $$;
revoke all on function public.set_profile_look(text,text) from public, anon, service_role;
grant execute on function public.set_profile_look(text,text) to authenticated;

create function public.sun_moon_profile_frames()
returns text[] language sql stable security definer set search_path='' as $$
  select coalesce(array_agg(f.frame order by f.frame),'{}'::text[])
  from sun_moon_private.frames f where f.user_id=auth.uid()
$$;
revoke all on function public.sun_moon_profile_frames() from public, anon, service_role;
grant execute on function public.sun_moon_profile_frames() to authenticated;

create function sun_moon_private.phase(s sun_moon_private.seasons, ts timestamptz)
returns text language sql stable set search_path='' as $$
  select case when not s.enabled then 'preview' when ts<s.starts_at then 'upcoming'
    when ts<s.earn_ends_at then 'earning' when ts<s.spend_ends_at then 'spend' else 'closed' end
$$;

-- Retain safe defaults: invalid or incomplete production catalogue never
-- opens the event. Configuration lives in tables accessible only to owners.
create function sun_moon_private.require_ready(s sun_moon_private.seasons)
returns boolean language sql stable set search_path='' as $$
  select
    (select count(*)=40 from sun_moon_private.puzzles p where p.version=s.puzzle_version)
    and (select count(*) between 1 and 15 and max(l.step)=count(*) from sun_moon_private.login_calendar l where l.season=s.id)
    and not exists (select 1 from (values ('sun'),('moon')) b(banner)
      where not exists (select 1 from sun_moon_private.draw_pool d where d.season=s.id and d.banner=b.banner
        group by d.banner having sum(d.weight_bp)=10000 and count(*) filter(where d.jackpot)=1
          and coalesce(sum(d.weight_bp) filter(where d.funds_pity),0)>=(s.hard_pull-s.soft_start)*s.pity_step_bp))
    and not exists (
      select 1 from sun_moon_private.catalog c where c.season=s.id and
      ((c.kind='chest' and (
           coalesce((select sum(p.weight_bp) from sun_moon_private.chest_pool p where p.season=s.id and p.chest=c.item),0) <> 10000 or
           exists (select 1 from sun_moon_private.chest_pool p join sun_moon_private.catalog sub on (p.season,p.item)=(sub.season,sub.item)
             where p.season=s.id and p.chest=c.item and sub.kind='chest')))
        or c.target=s.guarantee_frame or c.duplicate_marks>=s.marks_per_star
        or (c.kind='marks' and c.amount>=s.marks_per_star)))
    and not exists (
      select 1 from sun_moon_private.shop p join sun_moon_private.catalog c using(season,item)
      where p.season=s.id and (c.kind in ('marks','chest') or c.duplicate_marks>=p.cost_marks))
    and not exists (
      select 1 from sun_moon_private.draw_pool p join sun_moon_private.catalog c using(season,item)
      where p.season=s.id and ((p.jackpot and (c.kind<>'skin' or c.target is distinct from
        case p.banner when 'sun' then 'sun-moon-day-prize' else 'sun-moon-night-prize' end)) or
        (p.funds_pity and c.kind not in ('marks','chest'))))
    and not exists (select 1 from sun_moon_private.catalog c where c.season=s.id and c.kind='skin'
      and not exists(select 1 from public.skins k where k.id=c.target and k.active and k.source='event' and k.price_wp is null))
$$;

create function sun_moon_private.odds(s sun_moon_private.seasons,p_banner text,p_misses integer)
returns table(item text,label text,weight_bp integer,duplicate_marks integer,kind text)
language sql stable set search_path='' as $$
  select d.item,c.label,case when p_misses>=s.hard_pull-1 then case when d.jackpot then 10000 else 0 end
    when d.jackpot then d.weight_bp+greatest(0,p_misses+2-s.soft_start)*s.pity_step_bp
    when d.funds_pity then d.weight_bp-greatest(0,p_misses+2-s.soft_start)*s.pity_step_bp else d.weight_bp end, c.duplicate_marks,c.kind
  from sun_moon_private.draw_pool d join sun_moon_private.catalog c using(season,item)
  where d.season=s.id and d.banner=p_banner
$$;

create function sun_moon_private.roll()
returns integer language plpgsql volatile set search_path='' as $$
declare n bigint;
begin
  loop
    n:=('x'||substr(gen_random_uuid()::text,1,8))::bit(32)::bigint;
    if n < 4294960000 then return (n % 10000)::integer; end if;
  end loop;
end $$;

create function sun_moon_private.online_candidates(s sun_moon_private.seasons,u uuid, d date)
returns table(id uuid,finished_at timestamptz,opponent uuid)
language sql stable set search_path='' as $$
  select g.id,g.finished_at,case when g.white_id=u then g.black_id else g.white_id end
  from public.games g
  where u in (g.white_id,g.black_id) and g.white_id is not null and g.black_id is not null and g.white_id<>g.black_id
    and g.rated and g.integrity_reason is null and not g.engine_suspicious and g.engine_status<>'pending'
    and g.reason in ('checkmate','stalemate','draw','insufficient','threefold','fifty')
    and cardinality(g.moves)>=s.online_min_plies and g.finished_at>=s.starts_at and g.finished_at<s.earn_ends_at
    and g.finished_at>=d::timestamp at time zone 'Asia/Ho_Chi_Minh'
    and g.finished_at<(d+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'
    and not exists(select 1 from sun_moon_private.online_claims o where (o.season,o.user_id)=(s.id,u)
      and (o.game_id=g.id or (o.opponent=case when g.white_id=u then g.black_id else g.white_id end and o.day=d)))
$$;

create function sun_moon_private.grant_item(s sun_moon_private.seasons,u uuid,b text,reward text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c sun_moon_private.catalog; duplicate boolean:=false; affected integer;
begin
  select * into strict c from sun_moon_private.catalog where (season,item)=(s.id,reward);
  if c.kind='marks' then
    update sun_moon_private.wallets set marks=marks+c.amount where (season,user_id,banner)=(s.id,u,b);
  elsif c.kind='frame' then
    insert into sun_moon_private.frames(user_id,frame) values (u,c.target) on conflict do nothing;
    get diagnostics affected=row_count; duplicate:=affected=0;
  elsif c.kind='skin' then
    insert into public.user_skins(user_id,skin_id,source) values (u,c.target,'event') on conflict do nothing;
    get diagnostics affected=row_count; duplicate:=affected=0;
  elsif c.kind='keepsake' then
    insert into sun_moon_private.inventory values (s.id,u,b,c.item,1) on conflict do nothing;
    get diagnostics affected=row_count; duplicate:=affected=0;
  elsif c.kind='chest' then
    insert into sun_moon_private.inventory values (s.id,u,b,c.item,1)
      on conflict (season,user_id,banner,item) do update set count=sun_moon_private.inventory.count+1;
  end if;
  if duplicate and c.duplicate_marks>0 then
    update sun_moon_private.wallets set marks=marks+c.duplicate_marks where (season,user_id,banner)=(s.id,u,b);
  end if;
  return jsonb_strip_nulls(jsonb_build_object('item',c.item,'label',c.label,'kind',c.kind,
    'banner',b,'duplicate',duplicate,'amount',case when duplicate then c.duplicate_marks
      when c.kind='marks' then c.amount else null end));
end $$;

create function sun_moon_private.snapshot(s sun_moon_private.seasons,u uuid,ts timestamptz)
returns jsonb language plpgsql stable set search_path='' as $$
declare phase text:=sun_moon_private.phase(s,ts); d date:=(ts at time zone 'Asia/Ho_Chi_Minh')::date;
declare a sun_moon_private.accounts; forfeited boolean;
begin
  if not sun_moon_private.require_ready(s) then phase:='preview'; end if;
  forfeited:=phase='closed';
  select * into a from sun_moon_private.accounts where (season,user_id)=(s.id,u);
  return jsonb_build_object(
    'id',s.id,'version',s.puzzle_version,'phase',phase,'signedIn',u is not null,'today',d,
    'start',s.starts_at,'earnEnds',s.earn_ends_at,'spendEnds',s.spend_ends_at,
    'cost',s.marks_per_star,'solveMarks',s.marks_per_solve,'solvePoints',s.points_per_solve,
    'onlinePoints',s.points_per_online,'onlineMarks',s.marks_per_online,'onlineCap',s.online_daily_limit,
    'onlineMinPlies',s.online_min_plies,'softStart',s.soft_start,'hardPull',s.hard_pull,'pityStepBp',s.pity_step_bp,
    'activity',coalesce(a.activity,0),'goal',s.guarantee_points,'mainPrize',coalesce(a.main_prize,false),
    'freeAvailable',s.free_star and not coalesce(a.free_claimed,false),
    'wallet', (select jsonb_object_agg(b.banner,jsonb_build_object(
       'marks',case when forfeited then 0 else coalesce(w.marks,0) end,
       'stars',case when forfeited then 0 else coalesce(w.stars,0) end,
       'misses',coalesce(w.misses,0),'pulls',coalesce(w.pulls,0),
       'odds',coalesce((select jsonb_agg(to_jsonb(o) order by o.item)
         from sun_moon_private.odds(s,b.banner,coalesce(w.misses,0)) o),'[]'::jsonb)))
       from (values ('sun'),('moon')) b(banner)
       left join sun_moon_private.wallets w on (w.season,w.user_id,w.banner)=(s.id,u,b.banner)),
    'solved',coalesce((select jsonb_agg(puzzle_id order by puzzle_id) from sun_moon_private.solves where (season,user_id)=(s.id,u)),'[]'::jsonb),
    'checkins',coalesce((select jsonb_agg(day order by day) from sun_moon_private.logins where (season,user_id)=(s.id,u)),'[]'::jsonb),
    'calendar',coalesce((select jsonb_agg(to_jsonb(l)-'season' order by step) from sun_moon_private.login_calendar l where l.season=s.id),'[]'::jsonb),
    'onlineUsed',(select count(*) from sun_moon_private.online_claims where (season,user_id,day)=(s.id,u,d)),
    'online',case when phase='earning' and u is not null then coalesce((select jsonb_agg(to_jsonb(g)-'opponent') from
      (select * from sun_moon_private.online_candidates(s,u,d) order by finished_at desc limit 12) g),'[]'::jsonb) else '[]'::jsonb end,
    'inventory',coalesce((select jsonb_agg(jsonb_build_object('item',i.item,'banner',i.banner,'count',i.count,'label',c.label,'kind',c.kind)
      order by i.banner,i.item) from sun_moon_private.inventory i join sun_moon_private.catalog c using(season,item)
      where (i.season,i.user_id)=(s.id,u) and i.count>0 and (not forfeited or c.kind<>'chest')),'[]'::jsonb),
    'shop',coalesce((select jsonb_agg(jsonb_build_object('item',c.item,'label',c.label,'cost',p.cost_marks,'banner',p.banner) order by p.banner,c.item)
      from sun_moon_private.shop p join sun_moon_private.catalog c using(season,item) where p.season=s.id),'[]'::jsonb),
    'chestOdds',coalesce((select jsonb_agg(jsonb_build_object('chest',pool.chest,'title',ch.label,'label',c.label,'bp',pool.weight_bp)
      order by pool.chest,pool.item) from sun_moon_private.chest_pool pool join sun_moon_private.catalog c using(season,item)
      join sun_moon_private.catalog ch on (ch.season,ch.item)=(pool.season,pool.chest) where pool.season=s.id),'[]'::jsonb),
    'frames',coalesce((select jsonb_agg(frame order by frame) from sun_moon_private.frames where user_id=u),'[]'::jsonb)
  );
end $$;

create function public.sun_moon_progress()
returns jsonb language sql stable security definer set search_path='' as $$
  select sun_moon_private.snapshot(s,auth.uid(),statement_timestamp())
  from sun_moon_private.seasons s where s.current and sun_moon_private.can_access(s,auth.uid())
$$;
revoke all on function public.sun_moon_progress() from public, service_role;
grant execute on function public.sun_moon_progress() to anon, authenticated;

-- Public event hubs get only published dates, headlines and reward rates, never an account snapshot.
create function public.sun_moon_public()
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('phase',sun_moon_private.phase(s,statement_timestamp()),'earnEnds',s.earn_ends_at,
    'start',s.starts_at,'spendEnds',s.spend_ends_at,'cost',s.marks_per_star,'solveMarks',s.marks_per_solve,
    'loginSteps',(select count(*) from sun_moon_private.login_calendar l where l.season=s.id))
  from sun_moon_private.seasons s where s.current and s.enabled and sun_moon_private.require_ready(s)
    and sun_moon_private.can_access(s,auth.uid())
$$;
revoke all on function public.sun_moon_public() from public, service_role;
grant execute on function public.sun_moon_public() to anon,authenticated;

create function public.sun_moon_action(p_season text,p_request uuid,p_action text,p_banner text default null,
  p_target text default null,p_moves text[] default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  u uuid:=auth.uid(); ts timestamptz; d date; current_phase text; a sun_moon_private.accounts;
  s sun_moon_private.seasons; w sun_moon_private.wallets; p sun_moon_private.puzzles;
  reward sun_moon_private.login_calendar; prior sun_moon_private.requests; match record;
  expected text[]; reward_item text; b text:=p_banner; r integer; result jsonb:='{}'; payload jsonb;
  shop_cost integer; owned boolean; jackpot boolean; count_online integer;
begin
  if u is null then return jsonb_build_object('ok',false,'code','auth_required'); end if;
  if p_request is null or p_action is null or p_action not in ('checkin','solve','free','exchange','draw','buy','open','online')
    or (p_banner is not null and p_banner not in ('sun','moon')) or length(coalesce(p_target,''))>100
    or coalesce(cardinality(p_moves),0)>4 or (p_moves is not null and
      (array_ndims(p_moves)<>1 or exists(select 1 from unnest(p_moves) move where move is null or move !~ '^[a-h][1-8][a-h][1-8]$')))
    then return jsonb_build_object('ok',false,'code','invalid_action'); end if;
  if p_action in ('free','exchange','draw','buy','open','online') and b is null then
    return jsonb_build_object('ok',false,'code','invalid_action'); end if;
  select * into s from sun_moon_private.seasons where id=p_season and current for share;
  if not found or not s.enabled or not sun_moon_private.can_access(s,u) or not sun_moon_private.require_ready(s) then
    return jsonb_build_object('ok',false,'code','preview'); end if;
  if not exists(select 1 from public.profiles where id=u) then return jsonb_build_object('ok',false,'code','auth_required'); end if;
  payload:=jsonb_build_array(p_action,b,p_target,to_jsonb(p_moves));
  -- Serialize all event operations for this account, not just a single banner.
  perform pg_advisory_xact_lock(hashtextextended(s.id||':'||u::text,0));
  ts:=clock_timestamp(); current_phase:=sun_moon_private.phase(s,ts);
  d:=(ts at time zone 'Asia/Ho_Chi_Minh')::date;
  select * into prior from sun_moon_private.requests where (season,user_id,request_id)=(s.id,u,p_request);
  if found then
    if prior.payload<>payload then return jsonb_build_object('ok',false,'code','request_conflict'); end if;
    return prior.result||jsonb_build_object('replayed',true,'state',sun_moon_private.snapshot(s,u,ts));
  end if;
  if current_phase not in ('earning','spend') or (current_phase='spend' and p_action in ('checkin','solve','free','online'))
    then return jsonb_build_object('ok',false,'code',current_phase,'state',sun_moon_private.snapshot(s,u,ts)); end if;
  insert into sun_moon_private.accounts(season,user_id) values(s.id,u) on conflict do nothing;
  insert into sun_moon_private.wallets(season,user_id,banner) values(s.id,u,'sun'),(s.id,u,'moon') on conflict do nothing;
  select * into a from sun_moon_private.accounts where (season,user_id)=(s.id,u);
  select * into w from sun_moon_private.wallets where (season,user_id,banner)=(s.id,u,b);

  if p_action='checkin' then
    if exists(select 1 from sun_moon_private.logins where (season,user_id,day)=(s.id,u,d)) then
      return jsonb_build_object('ok',false,'code','already_claimed','state',sun_moon_private.snapshot(s,u,ts)); end if;
    select * into reward from sun_moon_private.login_calendar
      where season=s.id and step=1+(select count(*) from sun_moon_private.logins where (season,user_id)=(s.id,u));
    if not found then return jsonb_build_object('ok',false,'code','limit_reached'); end if;
    insert into sun_moon_private.logins values(s.id,u,d);
    update sun_moon_private.wallets set marks=marks+case banner when 'sun' then reward.sun_marks else reward.moon_marks end,
      stars=stars+case banner when 'sun' then reward.sun_stars else reward.moon_stars end where (season,user_id)=(s.id,u);
  elsif p_action='solve' then
    select * into p from sun_moon_private.puzzles where (version,id)=(s.puzzle_version,p_target);
    if not found then return jsonb_build_object('ok',false,'code','unknown_puzzle'); end if;
    -- Validate only the player's plies on the authored line, never the
    -- generated opponent plies. This is completion validation, not proof
    -- a human solved without reading the public practice solution.
    select array_agg(move order by ord) into expected from unnest(p.line) with ordinality e(move,ord) where ord%2=1;
    if p_moves is distinct from expected then return jsonb_build_object('ok',false,'code','wrong_solution'); end if;
    if exists(select 1 from sun_moon_private.solves where (season,user_id,puzzle_id)=(s.id,u,p.id)) then
      return jsonb_build_object('ok',false,'code','already_solved','state',sun_moon_private.snapshot(s,u,ts)); end if;
    insert into sun_moon_private.solves values(s.id,u,p.id);
    update sun_moon_private.wallets set marks=marks+s.marks_per_solve where (season,user_id,banner)=(s.id,u,p.banner);
    update sun_moon_private.accounts set activity=activity+s.points_per_solve where (season,user_id)=(s.id,u);
    result:=jsonb_build_object('banner',p.banner,'amount',s.marks_per_solve);
  elsif p_action='free' then
    if not s.free_star or a.free_claimed then return jsonb_build_object('ok',false,'code','already_claimed'); end if;
    update sun_moon_private.accounts set free_claimed=true where (season,user_id)=(s.id,u);
    update sun_moon_private.wallets set stars=stars+1 where (season,user_id,banner)=(s.id,u,b);
  elsif p_action='exchange' then
    if w.marks<s.marks_per_star then return jsonb_build_object('ok',false,'code','insufficient_marks'); end if;
    update sun_moon_private.wallets set marks=marks-s.marks_per_star,stars=stars+1 where (season,user_id,banner)=(s.id,u,b);
  elsif p_action='draw' then
    if w.stars<1 then return jsonb_build_object('ok',false,'code','insufficient_stars'); end if;
    r:=sun_moon_private.roll();
    select ranked.item into strict reward_item from (select o.item,sum(o.weight_bp) over (order by o.item) cumulative
       from sun_moon_private.odds(s,b,w.misses) o where o.weight_bp>0) ranked where ranked.cumulative>r order by ranked.cumulative limit 1;
    select p2.jackpot into jackpot from sun_moon_private.draw_pool p2 where (p2.season,p2.banner,p2.item)=(s.id,b,reward_item);
    update sun_moon_private.wallets set stars=stars-1,pulls=pulls+1,misses=case when jackpot then 0 else misses+1 end
      where (season,user_id,banner)=(s.id,u,b);
    result:=sun_moon_private.grant_item(s,u,b,reward_item);
  elsif p_action='buy' then
    select p2.cost_marks,
      (case c.kind when 'frame' then exists(select 1 from sun_moon_private.frames f where (f.user_id,f.frame)=(u,c.target))
       when 'skin' then exists(select 1 from public.user_skins k where (k.user_id,k.skin_id)=(u,c.target))
       when 'keepsake' then exists(select 1 from sun_moon_private.inventory i where (i.season,i.user_id,i.banner,i.item)=(s.id,u,b,c.item)) else false end)
        into shop_cost,owned from sun_moon_private.shop p2 join sun_moon_private.catalog c using(season,item)
        where (p2.season,p2.banner,p2.item)=(s.id,b,p_target);
    if not found then return jsonb_build_object('ok',false,'code','unavailable'); end if;
    if owned then return jsonb_build_object('ok',false,'code','already_owned'); end if;
    if w.marks<shop_cost then return jsonb_build_object('ok',false,'code','insufficient_marks'); end if;
    update sun_moon_private.wallets set marks=marks-shop_cost where (season,user_id,banner)=(s.id,u,b);
    result:=sun_moon_private.grant_item(s,u,b,p_target);
  elsif p_action='open' then
    if not exists(select 1 from sun_moon_private.inventory i join sun_moon_private.catalog c using(season,item)
        where (i.season,i.user_id,i.banner,i.item)=(s.id,u,b,p_target) and i.count>0 and c.kind='chest') then
      return jsonb_build_object('ok',false,'code','unavailable'); end if;
    r:=sun_moon_private.roll();
    select ranked.item into strict reward_item from (select p2.item,sum(p2.weight_bp) over (order by p2.item) cumulative
       from sun_moon_private.chest_pool p2 where (p2.season,p2.chest)=(s.id,p_target)) ranked where ranked.cumulative>r order by ranked.cumulative limit 1;
    update sun_moon_private.inventory set count=count-1 where (season,user_id,banner,inventory.item)=(s.id,u,b,p_target);
    result:=sun_moon_private.grant_item(s,u,b,reward_item);
  elsif p_action='online' then
    select count(*) into count_online from sun_moon_private.online_claims where (season,user_id,day)=(s.id,u,d);
    if count_online>=s.online_daily_limit then return jsonb_build_object('ok',false,'code','limit_reached'); end if;
    if p_target is null or p_target !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
      return jsonb_build_object('ok',false,'code','invalid_match'); end if;
    select * into match from sun_moon_private.online_candidates(s,u,d) g where g.id=p_target::uuid;
    if not found then return jsonb_build_object('ok',false,'code','invalid_match'); end if;
    insert into sun_moon_private.online_claims values(s.id,u,match.id,match.opponent,d,b);
    update sun_moon_private.wallets set marks=marks+s.marks_per_online where (season,user_id,banner)=(s.id,u,b);
    update sun_moon_private.accounts set activity=activity+s.points_per_online where (season,user_id)=(s.id,u);
    result:=jsonb_build_object('banner',b,'amount',s.marks_per_online);
  end if;
  update sun_moon_private.accounts set main_prize=true where (season,user_id)=(s.id,u) and not main_prize and activity>=s.guarantee_points;
  if found then
    insert into sun_moon_private.frames(user_id,frame) values(u,s.guarantee_frame) on conflict do nothing;
    result:=result||jsonb_build_object('mainPrize',true);
  end if;
  result:=jsonb_build_object('ok',true,'code','ok','result',result);
  insert into sun_moon_private.requests values(s.id,u,p_request,payload,result);
  return result||jsonb_build_object('state',sun_moon_private.snapshot(s,u,ts));
end $$;
revoke all on function public.sun_moon_action(text,uuid,text,text,text,text[]) from public, anon, service_role;
grant execute on function public.sun_moon_action(text,uuid,text,text,text,text[]) to authenticated;

revoke all on all tables in schema sun_moon_private from public, anon, authenticated, service_role;
revoke all on all functions in schema sun_moon_private from public, anon, authenticated, service_role;
notify pgrst,'reload schema';
commit;
