import bcrypt from 'bcryptjs';
import {Product,User,Setting} from '../models/index.js';
import {products,categories} from './data.js';

export function assertDemoSeedEnabled(){
  if(process.env.ALLOW_DEMO_SEED!=='true')throw new Error('Seeding requires explicit ALLOW_DEMO_SEED=true for this command.');
}
export function demoAccounts(){
  const production=process.env.NODE_ENV==='production';
  return [['ADMIN','Demo Admin','admin','admin@princenx.demo'],['CUSTOMER','Demo Customer','customer','customer@princenx.demo']].map(([key,name,role,localEmail])=>{
    const email=process.env[`DEMO_${key}_EMAIL`]||(production?'':localEmail);
    const password=process.env[`DEMO_${key}_PASSWORD`]||(production?'':'PrinceDemo123!');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12||password.length>72)throw new Error(`Set DEMO_${key}_EMAIL and a 12–72 character DEMO_${key}_PASSWORD before seeding.`);
    if(production&&password==='PrinceDemo123!')throw new Error('Use private demo passwords for deployed accounts.');
    return {email:email.toLowerCase(),password,name,role};
  });
}
export async function seedDemo(){
  assertDemoSeedEnabled();const accounts=demoAccounts();
  if(accounts[0].email===accounts[1].email)throw new Error('Admin and customer demo emails must differ.');
  // Natural keys add missing samples to partially populated databases. No $set,
  // deletes, image migrations, password resets or stock resets on existing rows.
  const now=new Date();
  for(const product of products)await Product.updateOne({name:product.name,category:product.category},{$setOnInsert:{...product,createdAt:now,updatedAt:now}},{upsert:true,timestamps:false});
  for(const account of accounts){
    const existing=await User.findOne({email:account.email});
    if(existing){if(existing.role!==account.role)throw new Error(`Existing ${account.role} demo email has a different role; choose another email.`);continue}
    await User.updateOne({email:account.email},{$setOnInsert:{...account,password:await bcrypt.hash(account.password,12),createdAt:now,updatedAt:now}},{upsert:true,timestamps:false});
  }
  for(const [kind,names] of [['category',categories],['brand',['Prince Essentials','Paper & Co.','Studio NX']]])for(const name of names)await Setting.updateOne({kind,name},{$setOnInsert:{value:'',active:true}},{upsert:true,timestamps:false});
  await Setting.updateOne({kind:'coupon',name:'WELCOME10'},{$setOnInsert:{value:'10',active:true}},{upsert:true,timestamps:false});
  console.log(`Demo seed complete. ${await Product.countDocuments({archived:false})} active products. Existing records preserved.`);
}

