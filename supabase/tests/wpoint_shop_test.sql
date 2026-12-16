-- Kiểm tra migration shop skin và Wpoint. Chạy sau migration, trong một giao dịch rồi rollback:
--   begin; <migration 20261211000000_create_wpoint_shop.sql> <file này> rollback;
-- Lỗi đầu tiên dừng cả khối với thông báo "FAIL: ...".
-- Gọi record_game với giá trị thời gian mặc định như spool đời trước.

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
  lease uuid;
  g_review uuid:=gen_random_uuid();
  reviewed jsonb:='{"status":"insufficient","positions":2,"topMoveMatchRate":0,"avgCpLoss":0,"suspicious":false}'::jsonb;
  rejected boolean := false;
begin
  select t.a, t.b, t.c into a, b, c from t_ids t;

  -- Mọi profile có ví; người mới có ví qua trigger.
  if exists (select 1 from public.profiles p where not exists (select 1 from public.wallets w where w.user_id = p.id)) then
    raise exception 'FAIL: profile without wallet';
  end if;

  -- Công thức điểm kết quả.
  if public.wp_game_result('win', 1500) is distinct from 65 then raise exception 'FAIL: win@1500 = %', public.wp_game_result('win', 1500); end if;
  if public.wp_game_result('win', 2600) is distinct from 100 then raise exception 'FAIL: win cap = %', public.wp_game_result('win', 2600); end if;
  if public.wp_game_result('loss', 1000) is distinct from 10 then raise exception 'FAIL: loss@1000'; end if;
  if public.wp_game_result('draw', 1299) is distinct from 25 then raise exception 'FAIL: draw@1299'; end if;

  -- Ván rank: A (1500) thắng B (1200).
  perform public.record_game(g1, a, b, array['e4'], 'w', 'checkmate', true, null, 'not_configured', 0, 0, -1, false);
  if (select balance from public.wallets where user_id = a) is distinct from 0 then raise exception 'FAIL: winner paid before review'; end if;
  if (select balance from public.wallets where user_id = b) is distinct from 0 then raise exception 'FAIL: loser paid before review'; end if;
  select lease_id into strict lease from public.claim_engine_review() where game_id=g1;
  if not public.complete_engine_review(g1,lease,reviewed) then raise exception 'FAIL: reviewed match not completed'; end if;
  if (select balance from public.wallets where user_id = a) is distinct from 65 then raise exception 'FAIL: winner balance'; end if;
  if (select balance from public.wallets where user_id = b) is distinct from 10 then raise exception 'FAIL: loser balance'; end if;

  -- Gọi lại cùng ván không cộng hai lần.
  perform public.record_game(g1, a, b, array['e4'], 'w', 'checkmate', true, null, 'not_configured', 0, 0, -1, false);
  select count(*) into n from public.wpoint_ledger where ref = g1::text;
  if n is distinct from 2 then raise exception 'FAIL: replay added rows (%)', n; end if;

  -- Giới hạn ván có thưởng mỗi ngày.
  update public.wpoint_rules set value = 1 where key = 'daily_rewarded_games';
  perform public.record_game(g2, a, b, array['e4'], null, 'stalemate', true, null, 'not_configured', 0, 0, -1, false);
  select lease_id into strict lease from public.claim_engine_review() where game_id=g2;
  if not public.complete_engine_review(g2,lease,reviewed) then raise exception 'FAIL: second reviewed match not completed'; end if;
  if (select settlement_status from public.games where id=g2) is distinct from 'confirmed' then raise exception 'FAIL: daily cap case did not settle'; end if;
  if (select balance from public.wallets where user_id = a) is distinct from 65 then raise exception 'FAIL: daily cap ignored'; end if;
  update public.wpoint_rules set value = 20 where key = 'daily_rewarded_games';

  -- Ván không rank và ván nghi dùng engine không có Wpoint.
  perform public.record_game(gen_random_uuid(), a, b, array['e4'], 'w', 'checkmate', false, null, 'not_configured', 0, 0, -1, false);
  perform public.record_game(g_review, a, c, array['e4'], 'w', 'checkmate', true, null, 'pending', 0, 0, -1, false);
  select lease_id into strict lease from public.claim_engine_review() where game_id=g_review;
  if not public.complete_engine_review(g_review,lease,'{"status":"reviewed","positions":20,"topMoveMatchRate":0.9,"avgCpLoss":5,"suspicious":true}'::jsonb) then raise exception 'FAIL: flagged review not recorded'; end if;
  if (select settlement_status from public.games where id=g_review) is distinct from 'review' then raise exception 'FAIL: flagged review status'; end if;
  if (select balance from public.wallets where user_id = a) is distinct from 65 then raise exception 'FAIL: unrated or suspicious paid'; end if;

  -- Sổ không âm.
  begin
    perform public.wp_apply(c, -1, 'admin', 'neg');
  exception when sqlstate 'P0001' then
    if sqlerrm is distinct from 'not enough wpoint' then raise; end if;
    rejected := true;
  end;
  if not rejected then raise exception 'FAIL: negative balance allowed'; end if;
  if (select balance from public.wallets where user_id = c) is distinct from 0
     or exists (select 1 from public.wpoint_ledger where user_id = c) then
    raise exception 'FAIL: rejected debit changed wallet or ledger';
  end if;

  update public.skins set active = true where id = 'sakura-blossom';
  perform public.wp_apply(c, 3500, 'admin', 'seed');
end;
$$;

-- Phần dưới chạy với quyền người chơi đã đăng nhập.
set local role authenticated;

-- B (10 Wpoint) mua không đủ tiền.
-- Chỉ bắt lỗi nghiệp vụ ngay quanh lời gọi; lỗi FAIL ở ngoài không thể bị nuốt.
select set_config('request.jwt.claims', json_build_object('sub', (select b from t_ids), 'role', 'authenticated')::text, true);
do $$
declare
  rejected boolean := false;
  old_ledger_count bigint;
begin
  select count(*) into old_ledger_count from public.wpoint_ledger;
  begin
    perform public.buy_skin('sakura-blossom');
  exception when sqlstate 'P0001' then
    if sqlerrm is distinct from 'not enough wpoint' then raise; end if;
    rejected := true;
  end;
  if not rejected then raise exception 'FAIL: bought without enough wpoint'; end if;
  if (select count(*) from public.wpoint_ledger) is distinct from old_ledger_count then
    raise exception 'FAIL: failed purchase changed ledger';
  end if;
  if (select count(*) from public.user_skins) is distinct from 0 then raise exception 'FAIL: skin given without payment'; end if;
  if (select balance from public.wallets) is distinct from 10 then raise exception 'FAIL: balance changed on failed buy'; end if;

  -- Chỉ thấy ví và sổ của mình.
  if (select count(*) from public.wallets) is distinct from 1 then raise exception 'FAIL: reads other wallets'; end if;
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
  if public.buy_skin('sakura-blossom') is distinct from 500 then raise exception 'FAIL: balance after buy'; end if;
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
  if (select equipped_skin from public.profiles where id = (select c from t_ids)) is distinct from 'sakura-blossom' then
    raise exception 'FAIL: equip';
  end if;
  perform public.equip_skin('default');
end;
$$;

reset role;
select 'wpoint shop tests passed' as result;
