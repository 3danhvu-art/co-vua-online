'use strict';
// Standalone isolated PGlite supplemental: original Shop V2 assertion bytes are unchanged.
// Select all 33 verified SQL files and verify that final migration is effective at fixture setup.
const assert=require('node:assert/strict');
const {mkdtempSync,mkdirSync,readFileSync,writeFileSync,cpSync,rmSync,readdirSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {createHash}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {files:db30}=require('./db33/supabase/tests/gate01-upgrade-lineages.json');
const files=[...db30,{file:'20261217030000_shop_chest_receipts.sql',sha256:'82d070b20c2ed8401da0a9586caf8d301b496d2fca4364baac7fa73d918d16b7'}];
files.push({file:'20261217040000_shop_checkout_quotes.sql',sha256:'5a144dbddf0740f0f1d70e706271d6149c4d4aa36cb843afa818b0a7f4ab301c'});
files.push({file:'20261217050000_shop_pending_resolution.sql',sha256:'bc106aa65ef3d20c975562ec029d84b374d0aa10250682a92b482bffe967e570'});
const root=join(__dirname,'db33','supabase');
const originals=readFileSync(join(root,'tests','shop_v2.test.cjs'),'utf8');
const origSha=createHash('sha256').update(originals).digest('hex');
const expectedBlob='a43ae4d2119f7b3bf6292111c5c68cec4bd62e8c';
const blob=createHash('sha1').update('blob '+Buffer.byteLength(originals)+'\0').update(originals).digest('hex');
assert.equal(blob,expectedBlob);
const migration=join(root,'migrations');
assert.deepEqual(readdirSync(migration).filter(p=>p.endsWith('.sql')).sort(),files.map(x=>x.file));
for(const f of files)assert.equal(createHash('sha256').update(readFileSync(join(migration,f.file))).digest('hex'),f.sha256);
assert.equal(files.length,33);
const work=mkdtempSync(join(tmpdir(),'wallet-shop30-'));
const symbol='  .filter((f) => f <= \x2720261217010000_shop_v2_prices_chests.sql\x27);';
const before='  await db.query('+String.fromCharCode(96)+'insert into auth.users ';
assert.equal(originals.split(symbol).length,2);
assert.equal(originals.split(before).length,2);
const marker="  const pin=(await db.query(\"select p.prosrc,p.prosecdef,t.tgenabled from pg_proc p join pg_trigger t on t.tgfoid=p.oid and t.tgname='apply_match_settlement' where p.oid='public.apply_match_settlement()'::regprocedure\")).rows[0];\n  assert.equal(MIGRATIONS.length,33);\n  assert.equal((await db.query(\"select to_regprocedure('public.resolve_shop_pending(uuid,uuid)') is not null receipt\")).rows[0].receipt,true);\n  assert.match(pin.prosrc,/order by id for no key update;/);\n  assert.equal(pin.prosecdef,true);\n  assert.equal(pin.tgenabled,'O');\n";
try {
  mkdirSync(join(work,'tests'));
  cpSync(migration,join(work,'migrations'),{recursive:true});
  const updated=originals.replace(symbol,'  ;').replace(before,marker+before);
  assert.equal(updated.replace(marker,'').replace('  ;',symbol),originals,'original assertions must be byte-identical');
  const testPath=join(work,'tests','shop_v2_full_chain.qa.test.cjs');
  writeFileSync(testPath,updated);
  console.log('shop fixture=original assertion bytes; migrations=33; effective trigger required per fixture; original-file-sha256='+origSha+' original-git-blob='+blob+' migration33-sha256='+files.at(-1).sha256);
  const proc=spawnSync(process.execPath,['--test',testPath],{stdio:'inherit'});
  if(proc.error)throw proc.error;
  process.exitCode=proc.status??1;
} finally {rmSync(work,{recursive:true,force:true});}
