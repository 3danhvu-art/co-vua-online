const assert = require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {test}=require('node:test');
const {freshDatabase,migrations}=require('./gate01.cjs');

const one = async (db,sql,...args)=>(await db.query(sql,args)).rows[0];
const points = (db,id)=>one(db,`select count(*)::int as n,coalesce(sum(delta),0)::int as total
    from public.wpoint_ledger where reason='game_result' and ref=$1`,id);
const snapshot = (db,ids)=>db.query(`select p.id,p.rating,w.balance from public.profiles p join public.wallets w
  on w.user_id=p.id where p.id=any($1::uuid[]) order by p.id`,[ids]).then(x=>x.rows);
const result={status:'insufficient',positions:1,topMoveMatchRate:0,avgCpLoss:0,suspicious:false};
const r1Files=migrations.filter(file=>/^2026121616/.test(file));
const mainClock=migrations.find(file=>file.startsWith('20261216180000_'));
const correction=migrations.find(file=>file.startsWith('20261216181000_'));
const defer=migrations.find(file=>file.startsWith('20261216182000_'));
const grants=migrations.find(file=>file.startsWith('20261216183000_'));
const durable=migrations.find(file=>file.startsWith('20261216184000_'));
const previous=migrations.filter(file=>!r1Files.includes(file)&&file!==mainClock&&file!==correction&&file!==defer&&file!==grants&&file!==durable);
assert.equal(r1Files.length,3);
assert.ok(mainClock&&correction&&defer&&grants&&durable);

async function users(db,a,b) {
  await db.query(`insert into auth.users(id,raw_user_meta_data) values
    ($1,'{"display_name":"Snapshot A"}'),($2,'{"display_name":"Snapshot B"}')`,[a,b]);
}

async function assertCanonical(db) {
  const signatures=(await db.query(`
    select p.pronargs,p.pronargdefaults,p.proargnames[14] as clock_arg,p.prosecdef,
      has_function_privilege('anon',p.oid,'EXECUTE') as anon,
      has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated,
      has_function_privilege('service_role',p.oid,'EXECUTE') as service,
      exists (select from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) grants
        where grants.grantee=0 and grants.privilege_type='EXECUTE') as public_grant
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname='record_game'
  `)).rows;
  assert.deepEqual(signatures,[{pronargs:14,pronargdefaults:8,clock_arg:'p_time_control',
    prosecdef:true,anon:false,authenticated:false,service:true,public_grant:false}]);
  const writable=(await db.query(`select a.attname from pg_attribute a
    where a.attrelid='public.games'::regclass and a.attnum>0 and not a.attisdropped
      and (has_column_privilege('service_role','public.games',a.attname,'UPDATE')
        or has_column_privilege('service_role','public.games',a.attname,'INSERT'))`)).rows;
  assert.deepEqual(writable,[]);
  assert.equal((await one(db,`select has_table_privilege('service_role','public.games','SELECT') read,
    has_table_privilege('service_role','public.games','DELETE,TRUNCATE') destructive`)).destructive,false);
  assert.equal((await one(db,`select has_table_privilege('service_role','public.games','SELECT') read`)).read,true);
  assert.equal((await one(db,`select count(*)::int n from pg_trigger
    where tgrelid='public.games'::regclass and tgname='apply_match_settlement'
      and tgenabled='O' and not tgisinternal`)).n,1);
}

async function finish(db,id) {
  const job=await one(db,'select * from public.claim_engine_review()');
  assert.equal(job.game_id,id);
  assert.equal((await one(db,'select public.complete_engine_review($1,$2,$3) ok',id,job.lease_id,result)).ok,true);
}

test('clean integrated schema has one canonical service-only recorder', async t => {
  const {db}=await freshDatabase(t);
  await assertCanonical(db);
});

test('R1 snapshot: a pending old-format game survives adding the incoming clock migration', async t => {
  const [white,black,id]=[randomUUID(),randomUUID(),randomUUID()];
  let before;
  const {db,restart}=await freshDatabase(t, async (old,file)=>{
    if (file!==mainClock) return;
    await users(old,white,black);
    before=await snapshot(old,[white,black]);
    await old.query(`select * from public.record_game($1,$2,$3,array['e4','e5'],'w','resign',
      true,null,'pending',0,0,-1,false)`,[id,white,black]);
    assert.deepEqual(await points(old,id),{n:0,total:0});
  });
  await assertCanonical(db);
  assert.deepEqual(await snapshot(db,[white,black]),before);
  assert.deepEqual(await one(db,'select settlement_status,time_control from public.games where id=$1',id),
    {settlement_status:'pending',time_control:null});
  await finish(db,id);
  const restored=await restart();
  assert.equal((await one(restored,'select settlement_status from public.games where id=$1',id)).settlement_status,'confirmed');
  assert.equal((await points(restored,id)).n,2);
  assert.equal((await one(restored,'select time_control from public.games where id=$1',id)).time_control,null);
});

test('main-only snapshot: a previously settled record is preserved when missing R1 versions are added', async t => {
  const [white,black,id]=[randomUUID(),randomUUID(),randomUUID()];
  let before,award;
  const chain=[...previous,mainClock,...r1Files,correction,defer,grants,durable];
  const {db,connect,restart}=await freshDatabase(t,async (old,file)=>{
    if(file!==r1Files[0]) return;
    await users(old,white,black);
    // Seed the historical row and ledger as an offline snapshot. The old recorder is not called.
    await old.query(`insert into public.games(id,white_id,black_id,moves,winner,reason,white_before,
      white_after,black_before,black_after,rated,engine_status,time_control)
      values ($1,$2,$3,array['d4','d5'],'w','resign',1200,1216,1200,1184,true,'pending','15+10')`,[id,white,black]);
    await old.query('update public.profiles set rating=1216 where id=$1',[white]);
    await old.query('update public.profiles set rating=1184 where id=$1',[black]);
    await old.query("select public.wp_award_game($1,$3,'win',1200),public.wp_award_game($2,$3,'loss',1200)",[white,black,id]);
    before=await snapshot(old,[white,black]);
    award=await points(old,id);
    assert.equal(award.n,2);
  },chain);
  await assertCanonical(db);
  const service=await connect();
  await service.query('set role service_role');
  await service.query(`select * from public.record_game($1,$2,$3,array['d4','d5'],'w','resign',
    true,null,'pending',0,0,-1,false,null)`,[id,white,black]);
  await finish(service,id);
  const restored=await restart();
  assert.deepEqual(await one(restored,'select settlement_status,time_control from public.games where id=$1',id),
    {settlement_status:'legacy',time_control:'15+10'});
  assert.deepEqual(await points(restored,id),award);
  assert.deepEqual(await snapshot(restored,[white,black]),before);
});
