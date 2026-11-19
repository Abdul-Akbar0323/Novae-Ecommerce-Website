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
api.get('/catalogue',async(_q,res)=>{const [products,categories,collections,reviews]=await Promise.all([db.product.findMany({where:{active:true},include:productInclude,orderBy:{createdAt:'desc'}}),db.category.findMany(),db.collection.findMany(),db.review.findMany({where:{approved:true},include:{user:{select:{name:true}}}})]);res.json({products:products.map(productView),categories,collections,reviews:reviews.map(r=>({id:r.id,productId:r.productId,userName:r.user.name,rating:r.rating,title:r.title,content:r.content,verified:r.verified,date:r.createdAt,helpful:0}))});});
api.get('/products',async(req,res)=>{const q=z.object({q:z.string().max(100).default(''),category:z.string().optional(),collection:z.string().optional(),filter:z.string().optional(),sort:z.enum(['name','price-asc','price-desc','newest']).default('newest'),page:z.coerce.number().int().min(1).default(1),limit:z.coerce.number().int().min(1).max(100).default(24)}).parse(req.query);const selectedCategory=q.category?await db.category.findFirst({where:{OR:[{id:q.category},{name:{equals:q.category,mode:'insensitive'}}]}}):null;const where:any={active:true,name:{contains:q.q,mode:'insensitive'},...(q.category?{categoryId:selectedCategory?.id||q.category}:{}),...(q.collection?{collections:{some:{collectionId:q.collection}}}:{})};if(q.filter==='sale')where.OR=[{data:{path:['onSale'],equals:true}},{data:{path:['discount'],gt:0}}];else if(q.filter){const field=({new:'newArrival',bestsellers:'bestseller',featured:'featured'} as any)[q.filter];if(field)where.data={path:[field],equals:true};}const [count,rows]=await Promise.all([db.product.count({where}),db.product.findMany({where,include:productInclude,skip:(q.page-1)*q.limit,take:q.limit,orderBy:q.sort==='price-asc'?{price:'asc'}:q.sort==='price-desc'?{price:'desc'}:q.sort==='newest'?{createdAt:'desc'}:{name:'asc'}})]);res.json({items:rows.map(productView),count,page:q.page});});
api.get('/products/:slug',async(req,res)=>{const p=await db.product.findUnique({where:{slug:String(req.params.slug)},include:productInclude});if(!p||!p.active)fail(404,'Product not found');res.json(productView(p));});

}
