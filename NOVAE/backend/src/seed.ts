import {db} from './core.js';
import {readFileSync} from 'node:fs';
const catalogue=JSON.parse(readFileSync(new URL('./catalogue.json',import.meta.url),'utf8'));
for(const category of catalogue.categories){
 await db.category.upsert({
  where:{id:category.id},
  create:category,
  update:{},
 });
}
for(const c of catalogue.collections)await db.collection.upsert({where:{id:c.id},create:c,update:{}});
for(const p of catalogue.products){
 const exists=await db.product.findUnique({where:{id:p.id}});
 if(exists){await db.product.update({where:{id:p.id},data:{images:{deleteMany:{},create:p.images.map((url:string,position:number)=>({url,position}))}}});continue;}
 const colors=p.colors.length?p.colors.map((x:any)=>x.name):[''];const sizes=p.sizes.length?p.sizes:[''];const combos=colors.flatMap((color:string)=>sizes.map((size:string)=>({color,size})));const stock=Math.max(0,Math.floor(p.stock));
 await db.product.create({data:{id:p.id,slug:p.slug,name:p.name,categoryId:p.category,price:Math.round(p.price*100),data:{...p,rating:0,reviewCount:0},images:{create:p.images.map((url:string,position:number)=>({url,position}))},collections:{create:p.collection.map((collectionId:string)=>({collectionId}))},variants:{create:combos.map((v:any,i:number)=>({id:`${p.id}-${i}`,sku:`NOVA-${p.id}-${i}`,...v,stock:Math.floor(stock/combos.length)+(i<stock%combos.length?1:0),movements:{create:{delta:Math.floor(stock/combos.length)+(i<stock%combos.length?1:0),reason:'Initial catalogue stock'}}}))}}});
}
console.log(`Seed complete: ${catalogue.products.length} catalogue products; no sample users, orders or reviews.`);await db.$disconnect();
