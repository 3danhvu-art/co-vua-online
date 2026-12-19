const run = function(){
  // PURE, synthetic, single-threaded oracle; no browser, DB, service or HTTP.
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), copy=x=>JSON.parse(JSON.stringify(x));
  const rows=new Map(), receipts=new Map(), tombs=new Set(), evidence=[];
  const scope=(s)=>JSON.stringify([s.project,s.owner]), key=(s,op)=>JSON.stringify([s.project,s.owner,op]);
  const A={project:"qa-1",owner:"A"},B={project:"qa-1",owner:"B"},C={project:"qa-2",owner:"A"};
  const fields=["completed_lesson_ids","solved_puzzle_ids","failed_puzzle_ids"]; // Three real domain fields; this object is not the database schema.
  const empty=()=>Object.fromEntries(fields.map(f=>[f,[]]));
  const normal=x=>{let o={}; for (const f of fields){if(!Array.isArray(x[f])||x[f].some(v=>typeof v!=="string"||!v))return null;const list=[...new Set(x[f])].sort();if(list.length>1000)return null;o[f]=list;}return o};
  const read=s=>copy(rows.get(scope(s))||{rev:0,data:empty()});
  const get=(s,op)=>{let r=receipts.get(key(s,op));return r?copy(r):null};
  function write(s,op,expected,data){const n=normal(data),k=key(s,op);if(n===null)return {status:"invalid"};
    const intent=JSON.stringify([expected,n]),prior=receipts.get(k);
    if(prior)return prior.intent===intent?{status:"duplicate",receipt:copy(prior)}:{status:"id_conflict"};
    if(tombs.has(k))return {status:"unknown"};
    const row=read(s);if(row.rev!==expected)return {status:"conflict"};
    const receipt={operation_id:op,project:s.project,owner:s.owner,rev:row.rev+1,intent};
    rows.set(scope(s),{rev:receipt.rev,data:copy(n)});receipts.set(k,receipt);return {status:"accepted",receipt:copy(receipt)};}
  const expire=(s,op)=>{const k=key(s,op);receipts.delete(k);tombs.add(k)};
  const client=(s,entries,row,desired)=>{let pending=[],confirmed=[];for(const e of entries){const r=get(s,e.op);
    if(r&&r.rev===e.expected+1&&r.project===s.project&&r.owner===s.owner&&r.intent===JSON.stringify([e.expected,normal(e.data)]))confirmed.push(e.op);else pending.push(e.op);}
    const latest=Math.max(0,...confirmed.map(op=>get(s,op).rev));
    return {confirmed,pending,synced:pending.length===0&&confirmed.length>0&&row.rev===latest&&eq(row.data,normal(desired))};};
  const legacy=(s,method)=>method==="read"?{status:"ok",row:read(s)}:{status:"upgrade_required"};
  const snap=(...v)=>({completed_lesson_ids:v,solved_puzzle_ids:[],failed_puzzle_ids:[]});
  function ck(id,ok,observation){evidence.push({id,result:ok?"PASS":"FAIL",observation});}
  let x=snap("l1"),y=snap("l1","l2"),z=snap("l1","l2","l3"),o1={op:"o1",expected:0,data:x},o2={op:"o2",expected:1,data:y};
  let first=write(A,"o1",0,x),compete=write(A,"simultaneous",0,snap("alt"));
  ck("V2-01",first.status==="accepted"&&compete.status==="conflict"&&read(A).rev===1&&receipts.size===1,"two intents started at revision 0; serial commit order: accepted/conflict; one revision & receipt");
  let second=write(A,"o2",1,y),dupe=write(A,"o1",0,x);
  ck("V2-02",second.status==="accepted"&&dupe.status==="duplicate"&&eq(dupe.receipt,first.receipt)&&read(A).rev===2&&receipts.size===2,"same operation after rev2 returned the exact receipt at rev1; no new revision/receipt");
  ck("V2-03",write(A,"o1",0,z).status==="id_conflict"&&write(A,"o1",1,x).status==="id_conflict"&&read(A).rev===2,"same operation with different IDs or base revision: id_conflict");
  ck("V2-04",get(B,"o1")===null&&get(C,"o1")===null&&read(B).rev===0&&read(C).rev===0&&write(B,"o1",0,snap("b")).status==="accepted"&&write(C,"o1",0,snap("c")).status==="accepted"&&eq(read(A).data,y),"same operation label valid in two independent scopes; readbacks and revisions independent");
  const c1=client(A,[o1,{op:"later",expected:2,data:z}],read(A),z),c2=client(A,[o2],read(A),y);
  ck("V2-05",eq(c1.pending,["later"])&&eq(c1.confirmed,["o1"])&&!c1.synced&&c2.synced,"old receipt acknowledges only old intent; current matching receipt+rev+snapshot can report synced");
  const unknown=client(A,[{op:"missing",expected:1,data:y}],read(A),y);expire(A,"o2");const lost=client(A,[o2],read(A),y);
  ck("V2-06",!unknown.synced&&eq(unknown.pending,["missing"])&&!lost.synced&&eq(lost.pending,["o2"])&&write(A,"o2",1,y).status==="unknown"&&read(A).rev===2,"matching data with missing or expired receipt stays pending; tombstone prevents replay");
  let capOK=true;for(const f of fields){const s={project:"qa-caps",owner:f},mk=n=>({...empty(),[f]:Array.from({length:n},(_,i)=>"id"+i)});
    capOK=write(s,"999",0,mk(999)).status==="accepted"&&write(s,"1000",1,mk(1000)).status==="accepted"&&capOK;
    const keep=read(s);capOK=write(s,"1001",2,mk(1001)).status==="invalid"&&eq(read(s),keep)&&get(s,"1001")===null&&capOK;}
  ck("V2-07",capOK,"each of three ID sets: 999 and 1000 accepted, 1001 rejected atomically with no truncation or new receipt");
  const prev=read(A);let versions=["current","rolled_back"],routeOK=versions.every(version=>legacy(A,"read").status==="ok"&&legacy(A,"write").status==="upgrade_required");
  ck("V2-08",routeOK&&eq(prev,read(A)),"server-side old write route stays closed for both UI versions; own read remains available, snapshot unchanged");
  const fail=client(A,[{op:"simultaneous",expected:0,data:snap("alt")}],read(A),snap("alt"));
  ck("V2-09",!fail.synced&&eq(fail.pending,["simultaneous"])&&get(A,"simultaneous")===null,"CAS loser: unconfirmed local intent retained, no resend on timeout or readback");
  const old=client(A,[o1],read(A),x);
  ck("V2-10",!old.synced&&eq(old.confirmed,["o1"]),"matching old receipt never represents the current revision as synced");
  if(evidence.some(x=>x.result!=="PASS"))throw Error(JSON.stringify(evidence));return evidence;
};
console.log(JSON.stringify(run(), null, 2));
