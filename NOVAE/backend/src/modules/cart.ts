import {limit,secure,cookieName} from '../security.js';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import {rateLimit} from 'express-rate-limit';
import {z} from 'zod';
import path from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {db,random,hash,passwordHash,passwordMatches,fail,HttpError,transaction,addressSchema,checkoutSchema,config,productInclude,productView,orderInclude,orderView,cartFor,cartView,quote} from '../core.js';

export function register(api:express.Router,auth:express.RequestHandler,admin:express.RequestHandler,setCookie:(res:any,value:string)=>void){
api.get('/cart',async(req:any,res)=>res.json(await cartView(db,req.session)));
const lineSchema=z.object({productId:z.string().max(80),color:z.string().max(80).nullable().default(null),size:z.string().max(40).nullable().default(null),quantity:z.number().int().min(1).max(99)}).strict();
async function changeLine(tx:any,s:any,input:any,mode:string){const v=await tx.variant.findUnique({where:{productId_color_size:{productId:input.productId,color:input.color||'',size:input.size||''}},include:{product:true}});if(!v||!v.active||!v.product.active)fail(400,'Choose a valid color and size');const c=await cartFor(tx,s);const key={cartId:c.id,variantId:v.id};const old=await tx.cartItem.findUnique({where:{cartId_variantId:key}});const quantity=mode==='add'?(old?.quantity||0)+input.quantity:input.quantity;if(quantity>v.stock||quantity>99)fail(409,'Not enough stock for that quantity');await tx.cartItem.upsert({where:{cartId_variantId:key},create:{...key,quantity},update:{quantity}});}
api.post('/cart/items',async(req:any,res)=>{const input=lineSchema.parse(req.body);await transaction(tx=>changeLine(tx,req.session,input,'add'));res.json(await cartView(db,req.session));});
api.put('/cart/items',async(req:any,res)=>{const input=lineSchema.parse(req.body);await transaction(tx=>changeLine(tx,req.session,input,'set'));res.json(await cartView(db,req.session));});
api.delete('/cart/items/:id',async(req:any,res)=>{const c=await cartFor(db,req.session);await db.cartItem.deleteMany({where:{id:req.params.id,cartId:c.id}});res.json(await cartView(db,req.session));});
api.post('/cart/import',async(req:any,res)=>{const inputs=z.array(lineSchema).max(100).parse(req.body);await transaction(async tx=>{const c=await cartFor(tx,req.session);if(c.migrated)return;for(const i of inputs)await changeLine(tx,req.session,i,'add');await tx.cart.update({where:{id:c.id},data:{migrated:true}});});res.json(await cartView(db,req.session));});
api.get('/wishlist',auth,async(req:any,res)=>res.json((await db.wishlist.findMany({where:{userId:req.user.id},include:{product:{include:productInclude}}})).map(w=>({product:productView(w.product),addedAt:w.createdAt}))));
api.put('/wishlist/:id',auth,async(req:any,res)=>{const p=await db.product.findUnique({where:{id:req.params.id}});if(!p||!p.active)fail(404,'Product not found');await db.wishlist.upsert({where:{userId_productId:{userId:req.user.id,productId:p.id}},create:{userId:req.user.id,productId:p.id},update:{}});res.json({ok:true});});
api.delete('/wishlist/:id',auth,async(req:any,res)=>{await db.wishlist.deleteMany({where:{userId:req.user.id,productId:req.params.id}});res.json({ok:true});});

}
