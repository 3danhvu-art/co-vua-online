'use strict';
// Browser/fixture helper, not production code. This is only an in-memory model
// of DB34's checkout admission decisions before the existing commerce body.
// lookupReceipt(uid,id) and lookupQuote(uid,id) must scope to that actual owner.
function decideCheckoutV2({uid,expectedOwner,requestId,quoteId,mode,policyRevision,lookupReceipt,lookupQuote}){
 const denied=(code,message)=>({error:{code,message}});
 const respond=reply=>({reply});
 if(uid==null || expectedOwner!==uid)
  return denied('42501','account no longer matches checkout intent');
 if(requestId==null)
  return denied('22023','request id required');

 // In PostgreSQL a transaction SHARE fence precedes this step. The browser
 // fixture does not simulate locks, server restarts, retries or durable commit.
 const previous=lookupReceipt(uid,requestId);
 if(previous?.status==='cancelled'){
  if(previous.requestId!==requestId)throw new Error('mock cancellation must carry the looked-up requestId');
  return respond({status:'cancelled',requestId});
 }
 // A paid result is returned only when an owner-visible quote matches the
 // stored product. A separate owner-only receipt lookup works without a quote.
 const proposed=lookupQuote(uid,quoteId);
 if(proposed && previous && previous.status!=='unknown'){
  const {kind,itemId}=proposed.quote;
  if(previous.status==='legacy'){
   if(previous.requestId!==requestId)throw new Error('mock ledger receipt has mismatched requestId');
   if(kind!=='chest')return denied('22023','opening intent already bound to a different product');
   return respond(previous);
  }
  if(previous.status==='committed'){
   if(previous.receipt?.requestId!==requestId)throw new Error('mock paid receipt has mismatched requestId');
   const paid=previous.receipt;
   const matches=kind==='chest'?paid.chestId===itemId:paid.kind===kind && paid.itemId===itemId;
   if(!matches)return denied('22023','opening intent already bound to a different product');
   return respond(previous);
  }
  throw new Error('unsupported mock prior checkout outcome');
 }
 if(mode!=='quoted_only')return respond({status:'shop_paused'});
 if(!proposed)return respond({status:'unavailable'});
 if(proposed.policyRevision!==policyRevision)
  return respond({status:'quote_changed',reason:'purchase_mode_changed'});
 // Existing quote expiry/terms/business guard follows in the browser fixture.
 return {offer:proposed};
}
module.exports={decideCheckoutV2};
