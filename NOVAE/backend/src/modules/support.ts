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
api.post('/reviews',auth,limit(20),async(req:any,res)=>{const input=z.object({productId:z.string(),rating:z.number().int().min(1).max(5),title:z.string().trim().min(2).max(100),content:z.string().trim().min(10).max(2000)}).strict().parse(req.body);const verified=!!await db.order.findFirst({where:{userId:req.user.id,status:'delivered',items:{some:{productId:input.productId}}}});await db.review.upsert({where:{userId_productId:{userId:req.user.id,productId:input.productId}},create:{...input,userId:req.user.id,verified},update:{...input,verified,approved:false}});res.json({message:'Review saved for moderation.'});});
api.post('/contact',limit(10),async(req,res)=>{const input=z.object({name:z.string().trim().min(2).max(100),email:z.string().email().max(254),subject:z.string().max(150),message:z.string().trim().min(10).max(5000),website:z.string().max(0).optional()}).strict().parse(req.body);const {website,...data}=input;await db.contact.create({data});res.json({message:'Your message has been saved for our team.'});});
api.post('/newsletter',limit(10),async(req,res)=>{const {email}=z.object({email:z.string().email().max(254).transform(s=>s.toLowerCase()),website:z.string().max(0).optional()}).strict().parse(req.body);await db.newsletter.upsert({where:{email},create:{email},update:{}});res.json({message:'Your subscription has been saved.'});});

}
