'use strict';
// D2 read-only application role QA. Setup uses only a disposable PG owner
// connection and one synthetic recorder call; no application-role writes.
const {test}=require('node:test');
const {assert,freshDatabase,id,rows,val,actor,storeGame,fund,assertRuntime,diag}=require('./d2-qa-bootstrap.cjs');
const personas=['guest','subject','related','unrelated'];
const fixture=async t=>{
 const f=await freshDatabase(t);await assertRuntime(f.db);
 const {db,a,b,c}=f,blockTarget=id(),invite=id(),game=id();
 const sentinel='synthetic D2 message',room='QA9A';
 await db.query("insert into auth.users(id,raw_user_meta_data) values ($1,'{\"display_name\":\"Test D\"}')",[blockTarget]);
 await fund(db,a,60000);
 await db.query("insert into public.user_skins(user_id,skin_id,source) values ($1,'horrorfic-chess','admin')",[a]);
 await db.query("insert into public.user_items(user_id,item_id,source) values ($1,'avatar:horrorfic-king','admin')",[a]);
 await db.query("update public.friendships set status='accepted',accepted_at=now() where user_a=least($1::uuid,$2::uuid) and user_b=greatest($1::uuid,$2::uuid)",[a,b]);
 await db.query('insert into public.direct_messages(sender,recipient,body) values ($1,$2,$3)',[a,b,sentinel]);
 await db.query("insert into public.match_invites(id,from_id,to_id,room_code,mode,rated,time_control) values ($1,$2,$3,$4,'classic',true,'5+3')",[invite,a,b,room]);
 await db.query("insert into public.social_events(user_id,kind,actor_id) values ($1,'friends_changed',$2)",[a,b]);
 await db.query('insert into public.user_blocks(blocker,blocked) values ($1,$2)',[a,blockTarget]);
 assert.equal((await storeGame(db,game,a,b,'5+3')).game_id,game);
 return {f,a,b,c,blockTarget,invite,game,sentinel,room,
  sessions:[await actor(f,null,'anon'),await actor(f,a),await actor(f,b),await actor(f,c)],
  blocked:await actor(f,blockTarget)};
};

const publicData=[
 {name:'profiles',field:'id',sid:'a',cols:'id,display_name,rating,created_at,name_changed_at,avatar,frame',vis:[1,1,1]},
 {name:'wallets',field:'user_id',sid:'a',cols:'user_id,balance,updated_at',vis:[1,0,0]},
 {name:'wpoint_ledger',field:'user_id',sid:'a',cols:'user_id,delta,balance_after,reason,ref,created_at',vis:[1,0,0]},
 {name:'user_skins',field:'user_id',sid:'a',cols:'user_id,skin_id,source',vis:[1,0,0]},
 {name:'user_items',field:'user_id',sid:'a',cols:'user_id,item_id,source',vis:[1,0,0]},
 {name:'games',field:'id',sid:'game',cols:'id,white_id,black_id,moves,reason,time_control,rated,settlement_status',vis:[1,1,0]},
];
const socialData=[
 {name:'friendships',field:'requested_by',sid:'a',cols:'user_a,user_b,requested_by,status,created_at,accepted_at',vis:[1,1,0]},
 {name:'direct_messages',field:'sender',sid:'a',cols:'id,sender,recipient,body,created_at,read_at',vis:[1,1,0]},
 {name:'match_invites',field:'id',sid:'invite',cols:'id,from_id,to_id,room_code,mode,rated,time_control,status,created_at,expires_at,responded_at',vis:[1,1,0]},
 {name:'user_blocks',field:'blocker',sid:'a',cols:'blocker,blocked,created_at',vis:[1,0,0]},
 {name:'social_events',field:'user_id',sid:'a',cols:'user_id,kind,actor_id,ref,created_at',vis:[1,0,0]},
];
async function projections(t,ctx,list,clean){
 const result={};
 for(const row of list){
  const query='select '+row.cols+' from public.'+row.name+' where '+row.field+'=$1';
  await assert.rejects(rows(ctx.sessions[0],query,[ctx[row.sid]]),{code:'42501'});
  const received=[];
  for(const [i,expect] of row.vis.entries()){
   const reply=await rows(ctx.sessions[i+1],query,[ctx[row.sid]]);
   assert.equal(reply.length,expect,row.name+':'+personas[i+1]);
   if(expect)clean(row.name,reply[0],ctx,i);
   received.push(reply.length);
  }
  result[row.name]={selectedFields:row.cols.split(','),seen:Object.fromEntries(personas.map((k,j)=>[k,j===0?'ACL_DENY':received[j-1]]))};
 }
 diag(t,{paths:'read-only native fixture rows',result});
}
test('D2 native roles: profile communal, economic owner rows, participant-only replay',async t=>{
 const ctx=await fixture(t);
 await projections(t,ctx,publicData,(name,r,ctx)=>{
  if(name==='profiles'){assert.equal(r.display_name,'Test A');assert.ok(Number.isInteger(r.rating));}
  if(name==='wallets')assert.equal(r.balance,60000);
  if(name==='wpoint_ledger')assert.deepEqual([r.reason,r.delta,r.balance_after],['admin',60000,60000]);
  if(name==='user_skins')assert.equal(r.skin_id,'horrorfic-chess');
  if(name==='user_items')assert.equal(r.item_id,'avatar:horrorfic-king');
  if(name==='games')assert.deepEqual([r.moves.length,r.time_control,r.settlement_status],[20,'5+3','pending']);
 });
});
test('D2 native social data: pair, chat, invite, block owner, event recipient',async t=>{
 const ctx=await fixture(t);
 await projections(t,ctx,socialData,(name,r,ctx)=>{
  if(name==='friendships')assert.equal(r.status,'accepted');
  if(name==='direct_messages')assert.equal(r.body,ctx.sentinel);
  if(name==='match_invites')assert.deepEqual([r.room_code,r.status,r.time_control],[ctx.room,'pending','5+3']);
  if(name==='user_blocks')assert.equal(r.blocked,ctx.blockTarget);
  if(name==='social_events')assert.deepEqual([r.kind,r.actor_id],['friends_changed',ctx.b]);
 });
 assert.deepEqual(await rows(ctx.blocked,'select blocker,blocked from public.user_blocks where blocker=$1',[ctx.a]),[]);
});
test('D2 native social read RPCs: owner inbox, friend roster, recipient invite, search projection',async t=>{
 const ctx=await fixture(t),[guest,a,b,c]=ctx.sessions;
 await assert.rejects(rows(guest,'select * from public.list_friends()'),{code:'42501'});
 const friends=async ch=>rows(ch,'select user_id,status from public.list_friends()');
 assert.deepEqual(await friends(a),[{user_id:ctx.b,status:'friend'}]);
 assert.deepEqual(await friends(b),[{user_id:ctx.a,status:'friend'}]);
 assert.deepEqual(await friends(c),[]);
 const blocked=async ch=>rows(ch,'select user_id from public.list_blocked()');
 assert.deepEqual(await blocked(a),[{user_id:ctx.blockTarget}]);
 for(const ch of [b,c,ctx.blocked])assert.deepEqual(await blocked(ch),[]);
 const invite=async ch=>rows(ch,'select id,room_code from public.list_match_invites()');
 assert.deepEqual(await invite(b),[{id:ctx.invite,room_code:ctx.room}]);
 for(const ch of [a,c])assert.deepEqual(await invite(ch),[]);
 const inbox=async ch=>rows(ch,'select * from public.inbox_summary()');
 assert.deepEqual(await inbox(b),[{friend_requests:0,match_invites:1,unread_messages:1}]);
 for(const ch of [a,c])assert.deepEqual(await inbox(ch),[{friend_requests:0,match_invites:0,unread_messages:0}]);
 const search=async(ch,q)=>rows(ch,'select * from public.search_players($1)',[q]);
 const bSearch=await search(b,'Test A');assert.equal(bSearch.length,1);assert.equal(bSearch[0].relation,'friend');
 const cSearch=await search(c,'Test A');assert.equal(cSearch.length,1);assert.equal(cSearch[0].relation,'none');
 assert.deepEqual(Object.keys(cSearch[0]),['user_id','display_name','rating','relation']);
 assert.deepEqual(await search(ctx.blocked,'Test A'),[]);assert.deepEqual(await search(a,'Test D'),[]);
 diag(t,{paths:'native RPC reads only',friendRoster:'related only',invites:'recipient pending and not expired',inboxCounts:'recipient only',blockedList:'blocker only',searchColumns:Object.keys(cSearch[0]),searchRelated:bSearch[0].relation,searchUnrelated:cSearch[0].relation,searchBothDirectionsExcludeBlockPair:true});
});
test('D2 native ACL catalog: no anon/Auth application DML and distinguish row-wide column grants',async t=>{
 const f=await freshDatabase(t);await assertRuntime(f.db);
 const db=f.db,allow=new Set([...publicData,...socialData].map(x=>x.name)),tables=[];
 for(const tableName of allow){
  const name='public.'+tableName;
  const scope=(await rows(db,"select relrowsecurity from pg_class where oid=$1::regclass",[name]))[0];
  assert.equal(scope.relrowsecurity,true);
  assert.equal(await val(db,"select has_table_privilege('anon',$1,'SELECT') v",[name]),false);
  assert.equal(await val(db,"select has_table_privilege('authenticated',$1,'SELECT') v",[name]),true);
  const policy=await rows(db,"select policyname from pg_policies where schemaname='public' and tablename=$1 and cmd='SELECT' order by policyname",[tableName]);
  assert.ok(policy.length>0);
  const total=await val(db,"select count(*)::int v from pg_attribute where attrelid=$1::regclass and attnum>0 and not attisdropped",[name]);
  const byCol=await rows(db,`select attname::text field,
    has_column_privilege('authenticated',$1::text,attname::text,'SELECT') as readable,
    has_column_privilege('authenticated',$1::text,attname::text,'UPDATE') as writable
    from pg_attribute where attrelid=$1::regclass and attnum>0 and not attisdropped order by attnum`,[name]);
  assert.equal(byCol.filter(x=>x.readable).length,total);
  const writeByRole={};
  for(const role of ['anon','authenticated','service_role']){
   const mutations=[];
   for(const op of ['INSERT','UPDATE','DELETE','TRUNCATE']){
    if(await val(db,'select has_table_privilege($1,$2,$3) v',[role,name,op]))mutations.push(op);
   }
   const cols=await val(db,`select count(*)::int v from pg_attribute
      where attrelid=$2::regclass and attnum>0 and not attisdropped and
      (has_column_privilege($1::name,$2::text,attname::text,'INSERT') or
       has_column_privilege($1::name,$2::text,attname::text,'UPDATE'))`,[role,name]);
   if(role!=='service_role'){assert.deepEqual(mutations,[]);assert.equal(cols,0);}
   writeByRole[role]={table:mutations,writableColumns:cols};
  }
  // Report counts/categories for operational game fields, never values or a query to retrieve them.
  tables.push({table:tableName,rls:true,readPolicies:policy.map(x=>x.policyname),authenticatedReadableColumnCount:total,
   ...(tableName==='profiles'?{profileCatalogColumns:byCol.map(x=>x.field)}:{}),
   ...(tableName==='games'?{includesInternalReviewBookkeeping:byCol.some(x=>x.field.startsWith('engine_review_'))}:{}),writeByRole});
 }
 const fns=[
  ['public.search_players(text)','authenticated'],['public.list_friends()','authenticated'],
  ['public.list_blocked()','authenticated'],['public.list_match_invites()','authenticated'],['public.inbox_summary()','authenticated'],
  ['public.send_direct_message(uuid,text)','authenticated'],['public.send_friend_request(uuid)','authenticated'],
  ['public.send_match_invite(uuid,text,text,boolean,text)','authenticated'],
  ['public.mark_conversation_read(uuid)','authenticated'],['public.set_display_name(text)','authenticated'],
  ['public.get_shop_checkout_receipt(uuid)','authenticated'],
  ['public.set_shop_purchase_mode(text)','service_role'],
 ];
 for(const [signature,role] of fns){
  assert.equal(await val(db,"select has_function_privilege($1,$2,'EXECUTE') v",[role,signature]),true);
  assert.equal(await val(db,"select has_function_privilege('anon',$1,'EXECUTE') v",[signature]),false);
  if(role==='service_role')assert.equal(await val(db,"select has_function_privilege('authenticated',$1,'EXECUTE') v",[signature]),false);
 }
 for(const name of ['public.social_me()','public.social_blocked_between(uuid,uuid)','public.social_emit(uuid,text,uuid,text)']){
  assert.equal(await val(db,"select has_function_privilege('authenticated',$1,'EXECUTE') v",[name]),false);
 }
 const publication=await val(db,"select exists(select 1 from pg_publication where pubname='supabase_realtime') v");
 diag(t,{tables,rpcScopes:fns,realtimePublicationExistsInNativeFixture:publication,
  classification:'catalog ACL and RLS definitions; no app client DML or actual subscription'});
});
