import {rateLimit} from 'express-rate-limit';
export const limit=(max:number)=>rateLimit({windowMs:15*60*1000,limit:max,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many requests. Please try again later.'}});
export const secure=process.env.NODE_ENV==='production';export const cookieName=secure?'__Host-novae':'novae';
