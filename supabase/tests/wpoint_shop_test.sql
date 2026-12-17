-- Kiểm tra migration shop skin và Wpoint. Chạy sau migration, trong một giao dịch rồi rollback:
--   begin; <migration 20261211000000_create_wpoint_shop.sql> <file này> rollback;
-- Lỗi đầu tiên dừng cả khối với thông báo "FAIL: ...".
-- Chỉ dùng cho migration 20261211 đứng riêng: từ 20261217 (shop v2) buy_skin luôn báo P0002,
-- phần mua/trang bị mới được kiểm tra trong supabase/tests/shop_v2.test.cjs.
-- record_game luôn gọi đủ 13 tham số như máy chủ Node.

create temp table t_ids as
select gen_random_uuid() as a, gen_random_uuid() as b, gen_random_uuid() as c;
grant select on t_ids to authenticated;

insert into auth.users (id, aud, role, email, raw_user_meta_data)
select a, 'authenticated', 'authenticated', 'wp-a@test.invalid', '{"display_name":"wp_test_a"}'::jsonb from t_ids
union all select b, 'authenticated', 'authenticated', 'wp-b@test.invalid', '{"display_name":"wp_test_b"}'::jsonb from t_ids
union all select c, 'authenticated', 'authenticated', 'wp-c@test.invalid', '{"display_name":"wp_test_c"}'::jsonb from t_ids;

update public.profiles set rating = 1500 where id = (select a from t_ids);

do $$
declare
  a uuid; b uuid; c uuid;
  g1 uuid := gen_random_uuid();
  g2 uuid := gen_random_uuid();
  n integer;
  v integer;
begin
  select t.a, t.b, t.c into a, b, c from t_ids t;

  -- Mọi profile có ví; người mới có ví qua trigger.
  if exists (select 1 from public.profiles p where not exists (select 1 from public.wallets w where w.user_id = p.id)) then
    raise exception 'FAIL: profile without wallet';
  end if;

  -- Công thức điểm kết quả.
  if public.wp_game_result('win', 1500) <> 65 then raise exception 'FAIL: win@1500 = %', public.wp_game_result('win', 1500); end if;
  if public.wp_game_result('win', 2600) <> 100 then raise exception 'FAIL: win cap = %', public.wp_game_result('win', 2600); end if;
  if public.wp_game_result('loss', 1000) <> 10 then raise exception 'FAIL: loss@1000'; end if;
  if public.wp_game_result('draw', 1299) <> 25 then raise exception 'FAIL: draw@1299'; end if;

  -- Ván rank: A (1500) thắng B (1200).
  perform public.record_game(g1, a, b, array['e4'], 'w', 'checkmate', true, null, 'not_configured', 0, 0, -1, false);
  if (select balance from public.wallets where user_id = a) <> 65 then raise exception 'FAIL: winner balance'; end if;
  if (select balance from public.wallets where user_id = b) <> 10 then raise exception 'FAIL: loser balance'; end if;

  -- Gọi lại cùng ván không cộng hai lần.
  perform public.record_game(g1, a, b, array['e4'], 'w', 'checkmate', true, null, 'not_configured', 0, 0, -1, false);
  select count(*) into n from public.wpoint_ledger where ref = g1::text;
  if n <> 2 then raise exception 'FAIL: replay added rows (%)', n; end if;

  -- Ván không rank và ván nghi dùng engine không có Wpoint.
  perform public.record_game(gen_random_uuid(), a, b, array['e4'], 'w', 'checkmate', false, null, 'not_configured', 0, 0, -1, false);
  perform public.record_game(gen_random_uuid(), a, b, array['e4'], 'w', 'checkmate', true, null, 'reviewed', 20, 0.9, 5, true);
  if (select balance from public.wallets where user_id = a) <> 65 then raise exception 'FAIL: unrated or suspicious paid'; end if;

  -- Giới hạn ván có thưởng mỗi ngày.
  update public.wpoint_rules set value = 1 where key = 'daily_rewarded_games';
  perform public.record_game(g2, a, b, array['e4'], null, 'stalemate', true, null, 'not_configured', 0, 0, -1, false);
  if (select balance from public.wallets where user_id = a) <> 65 then raise exception 'FAIL: daily cap ignored'; end if;
  update public.wpoint_rules set value = 20 where key = 'daily_rewarded_games';

  -- Sổ không âm.
  begin
    perform public.wp_apply(c, -1, 'admin', 'neg');
    raise exception 'FAIL: negative balance allowed';
  exception when sqlstate 'P0001' then null;
  end;

  update public.skins set active = true where id = 'sakura-blossom';
  perform public.wp_apply(c, 3500, 'admin', 'seed');
end;
$$;

-- Phần dưới chạy với quyền người chơi đã đăng nhập.
set local role authenticated;

-- B (10 Wpoint) mua không đủ tiền.
select set_config('request.jwt.claims', json_build_object('sub', (select b from t_ids), 'role', 'authenticated')::text, true);
do $$
begin
  begin
    perform public.buy_skin('sakura-blossom');
    raise exception 'FAIL: bought without enough wpoint';
  exception when sqlstate 'P0001' then null;
  end;
  if (select count(*) from public.user_skins) <> 0 then raise exception 'FAIL: skin given without payment'; end if;
  if (select balance from public.wallets) <> 10 then raise exception 'FAIL: balance changed on failed buy'; end if;

  -- Chỉ thấy ví và sổ của mình.
  if (select count(*) from public.wallets) <> 1 then raise exception 'FAIL: reads other wallets'; end if;
  if exists (select 1 from public.wpoint_ledger where user_id <> (select b from t_ids)) then
    raise exception 'FAIL: reads other ledger rows';
  end if;

  -- Không gọi được hàm nội bộ, không ghi được bảng.
  begin
    perform public.wp_apply((select b from t_ids), 1000, 'admin', 'hack');
    raise exception 'FAIL: wp_apply callable';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.wallets set balance = 99999;
    raise exception 'FAIL: wallet writable';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.equip_skin('sakura-blossom');
    raise exception 'FAIL: equipped unowned skin';
  exception when sqlstate 'P0004' then null;
  end;
end;
$$;

-- C (3500 Wpoint) mua, mua lại, trang bị.
select set_config('request.jwt.claims', json_build_object('sub', (select c from t_ids), 'role', 'authenticated')::text, true);
do $$
begin
  if public.buy_skin('sakura-blossom') <> 500 then raise exception 'FAIL: balance after buy'; end if;
  begin
    perform public.buy_skin('sakura-blossom');
    raise exception 'FAIL: bought twice';
  exception when sqlstate 'P0003' then null;
  end;
  begin
    perform public.buy_skin('royal-crimson');
    raise exception 'FAIL: bought inactive skin';
  exception when sqlstate 'P0002' then null;
  end;
  perform public.equip_skin('sakura-blossom');
  if (select equipped_skin from public.profiles where id = (select c from t_ids)) <> 'sakura-blossom' then
    raise exception 'FAIL: equip';
  end if;
  perform public.equip_skin('default');
end;
$$;

reset role;
select 'wpoint shop tests passed' as result;
