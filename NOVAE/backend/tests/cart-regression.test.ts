import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCartQueue, buyNow, checkoutRequestId } from '../../frontend/src/lib/cart-actions.ts';
import { api, ApiError } from '../../frontend/src/lib/api.ts';

function deferred<T>() { let resolve!: (value:T)=>void; let reject!: (error:Error)=>void;const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no});return {promise,resolve,reject}; }

test('Buy Now waits for server acknowledgement before navigating',async()=>{
 const saved=deferred<boolean>();const visits:string[]=[];
 const action=buyNow(()=>saved.promise,path=>visits.push(path));
 await Promise.resolve();assert.deepEqual(visits,[]);
 saved.resolve(true);await action;assert.deepEqual(visits,['/checkout']);
});
test('failed Add to Cart does not navigate to checkout',async()=>{
 const visits:string[]=[];await buyNow(async()=>false,path=>visits.push(path));assert.deepEqual(visits,[]);
});
test('cart reads and mutations stay ordered and remain busy until all finish',async()=>{
 const pending:number[]=[];const order:string[]=[];const gate=deferred<void>();
 const queue=createCartQueue(n=>pending.push(n));
 const read=queue(async()=>{order.push('read-start');await gate.promise;order.push('read-end')});
 const write=queue(async()=>{order.push('write');return 'saved'});
 await Promise.resolve();assert.deepEqual(order,['read-start']);assert.deepEqual(pending,[1,2]);
 gate.resolve();await read;assert.equal(await write,'saved');
 assert.deepEqual(order,['read-start','read-end','write']);assert.deepEqual(pending,[1,2,1,0]);
});
test('failed cart operation does not poison following retries',async()=>{
 const pending:number[]=[];const queue=createCartQueue(n=>pending.push(n));
 const failed=queue(async()=>{throw Error('network failure')});const success=queue(async()=>42);
 await assert.rejects(failed,/network failure/);assert.equal(await success,42);assert.equal(pending.at(-1),0);
});
test('checkout UUID works without crypto.randomUUID on HTTP LAN origins',()=>{
 const id=checkoutRequestId({getRandomValues:(array:any)=>{array.fill(7);return array}});
 assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
test('API session bootstrap and rejection recovery',async t=>{
 const originalFetch=globalThis.fetch;
 try {
  await t.test('parallel catalogue/cart requests share one initial session',async()=>{
   const gate=deferred<void>();let sessions=0;let endpoints=0;
   globalThis.fetch=async(input:any)=>{if(String(input).endsWith('/session')){sessions++;await gate.promise;return Response.json({csrf:'old-token',user:null})}endpoints++;return Response.json([])};
   const catalogue=api('/catalogue'),cart=api('/cart');await Promise.resolve();
   assert.equal(sessions,1);assert.equal(endpoints,0);gate.resolve();await Promise.all([catalogue,cart]);assert.equal(endpoints,2);
  });
  await t.test('explicit pre-route session rejection refreshes CSRF and retries once',async()=>{
   const tokens:string[]=[];let refreshes=0;
   globalThis.fetch=async(input:any,options:any)=>{if(String(input).endsWith('/session')){refreshes++;return Response.json({csrf:'new-token',user:null})}tokens.push(options.headers['X-CSRF-Token']);return tokens.length===1?Response.json({code:'SESSION_EXPIRED',error:'Expired'},{status:403}):Response.json({ok:true})};
   const result=await api('/cart/items',{method:'POST',body:{quantity:1}});assert.equal(result.ok,true);assert.deepEqual(tokens,['old-token','new-token']);assert.equal(refreshes,1);
  });
  await t.test('origin/authorization failures are not replayed',async()=>{
   let requests=0;globalThis.fetch=async()=>{requests++;return Response.json({error:'Origin is not allowed'},{status:403})};
   await assert.rejects(api('/cart/items',{method:'POST',body:{}}),/Origin/);assert.equal(requests,1);
  });
  await t.test('uncertain network failures are not replayed as duplicate adds',async()=>{
   let requests=0;globalThis.fetch=async()=>{requests++;throw new TypeError('Failed to fetch')};
   await assert.rejects(api('/cart/items',{method:'POST',body:{}}),(e:any)=>e instanceof ApiError&&e.status===0&&e.message.includes('backend'));assert.equal(requests,1);
  });
 }finally{globalThis.fetch=originalFetch}
});
