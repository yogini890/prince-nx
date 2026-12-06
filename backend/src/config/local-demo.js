// Shared startup entry point for the database-free Render demo and optional
// legacy local MongoDB helper. Production memory mode never imports MongoDB's
// development helper or downloads a binary.
export async function startDemoDatabase(){
 if(process.env.DEMO_MODE==='true'){
  const {resetMemory,markMemoryReady}=await import('../models/memory-models.js');
  const {Product,User,Setting}=await import('../models/index.js');
  const {products,categories}=await import('../seed/data.js');
  const {demoAccounts}=await import('../seed/seed-demo.js');
  const {default:bcrypt}=await import('bcryptjs');
  const accounts=demoAccounts();if(accounts[0].email===accounts[1].email)throw new Error('Demo admin and customer emails must differ.');
  resetMemory();await Product.insertMany(products);
  for(const account of accounts)await User.create({...account,password:await bcrypt.hash(account.password,12)});
  for(const [kind,names] of [['category',categories],['brand',['Prince Essentials','Paper & Co.','Studio NX']]])for(const name of names)await Setting.create({kind,name,value:'',active:true});
  await Setting.create({kind:'coupon',name:'WELCOME10',value:'10',active:true});markMemoryReady();
  return {kind:'memory',stop:async()=>resetMemory()};
 }
 const uri=/^mongodb:\/\/127\.0\.0\.1:(\d+)\/[\w-]+$/.exec(process.env.MONGODB_URI??'');
 if(process.env.NODE_ENV==='production'||process.env.ALLOW_DEMO_SEED!=='true'||!uri)throw new Error('Local MongoDB startup requires development mode, ALLOW_DEMO_SEED=true and a local MONGODB_URI.');
 const {MongoMemoryServer}=await import('mongodb-memory-server');
 const {mkdir}=await import('node:fs/promises');const {resolve}=await import('node:path');
 const dbPath=resolve('.demo-mongo');await mkdir(dbPath,{recursive:true});
 return MongoMemoryServer.create({instance:{port:Number(uri[1]),portGeneration:false,dbPath,storageEngine:'wiredTiger'}});
}
