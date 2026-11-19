import {app} from './app.js';
import {db} from './core.js';
import nodemailer from 'nodemailer';
const port=Number(process.env.PORT||3001);
const server=app.listen(port,()=>console.log(`NOVAÉ API listening on ${port}`));
const transport=nodemailer.createTransport({host:process.env.SMTP_HOST||'localhost',port:Number(process.env.SMTP_PORT||1025),secure:process.env.SMTP_SECURE==='true',...(process.env.SMTP_USER?{auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}}:{})});
let working=false;
const timer=setInterval(async()=>{if(working)return;working=true;try{const jobs=await db.emailJob.findMany({where:{sentAt:null,nextAttempt:{lte:new Date()},attempts:{lt:10}},take:10});for(const j of jobs){try{await transport.sendMail({from:process.env.SMTP_FROM||'NOVAÉ <store@localhost>',to:j.recipient,subject:j.subject,text:j.text,messageId:`<${j.id}@novae.local>`});await db.emailJob.update({where:{id:j.id},data:{sentAt:new Date(),text:'[Delivered]'}});}catch{await db.emailJob.update({where:{id:j.id},data:{attempts:{increment:1},nextAttempt:new Date(Date.now()+Math.min(86400000,30000*2**j.attempts))}});}}}catch{console.error(JSON.stringify({event:'email_worker_failed'}));}finally{working=false;}},10000);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{clearInterval(timer);server.close(async()=>{await db.$disconnect();process.exit(0);});setTimeout(()=>process.exit(1),15000).unref();});
