import {db,passwordHash} from './core.js';
import {z} from 'zod';
const email=z.string().email().parse(process.env.ADMIN_EMAIL).toLowerCase();const password=z.string().min(12).max(128).parse(process.env.ADMIN_PASSWORD);
const existing=await db.user.findUnique({where:{email}});if(existing)throw Error('Account already exists. Use an audited role change instead.');
await db.user.create({data:{email,name:process.env.ADMIN_NAME||'Administrator',passwordHash:await passwordHash(password),role:'ADMIN',verified:true}});console.log('Administrator created. Clear ADMIN_PASSWORD from your environment.');await db.$disconnect();
