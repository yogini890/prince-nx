import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import mongoose from 'mongoose';import {MongoMemoryServer} from 'mongodb-memory-server';import request from 'supertest';import bcrypt from 'bcryptjs';import {app} from '../src/app.js';import {Product,User,Order,Setting} from '../src/models/index.js';import {products} from '../src/seed/data.js';import {totals} from '../src/controllers/commerce.js';
let mongo,token,admin,product;
before(async()=>{process.env.JWT_SECRET='test-only-secret-with-at-least-32-characters';mongo=await MongoMemoryServer.create();await mongoose.connect(mongo.getUri());await Promise.all([User.init(),Order.init()]);await Product.insertMany(products);product=await Product.findOne();await User.create({name:'Admin',email:'admin@test.demo',password:await bcrypt.hash('Password123!',4),role:'admin'});admin=(await request(app).post('/api/auth/login').send({email:'admin@test.demo',password:'Password123!'})).body.token;token=(await request(app).post('/api/auth/register').send({name:'Test Customer',email:'customer@test.demo',password:'Password123!'})).body.token;});
after(async()=>{await mongoose.disconnect();await mongo?.stop()});
const authed=(method,path,t=token)=>request(app)[method](path).set('Authorization','Bearer '+t);
test('server totals, discounts and delivery threshold',()=>{assert.deepEqual(totals([{price:100,quantity:2}]),{subtotal:200,discount:0,delivery:49,total:249});assert.equal(totals([{price:600,quantity:1}],{active:true,value:'10'}).total,540)});
test('login rejects wrong password and admin APIs reject customers',async()=>{assert.equal((await request(app).post('/api/auth/login').send({email:'customer@test.demo',password:'wrongpass'})).status,401);assert.equal((await authed('get','/api/admin/dashboard')).status,403)});
test('persisted cart, idempotent order, payment retries, COD and admin fulfilment',async()=>{let r=await authed('put','/api/account/cart').send({product:product.id,quantity:2,variant:'Standard'});assert.equal(r.status,200);r=await authed('get','/api/account/cart');assert.equal(r.body.items[0].quantity,2);const body={key:crypto.randomUUID(),method:'Demo UPI',address:{name:'Demo Customer',phone:'9999999999',line:'Sample address only',city:'Demo City',pincode:'400001'}};r=await authed('post','/api/account/orders').send(body);assert.equal(r.status,200);const id=r.body._id;assert.equal(r.body.total,product.price*2+49);assert.equal((await authed('post','/api/account/orders').send(body)).body._id,id);assert.equal(await Order.countDocuments(),1);for(const outcome of ['failed','cancelled','success']){r=await authed('post',`/api/account/orders/${id}/payment`).send({outcome});assert.equal(r.status,200);assert.equal(r.body.paymentStatus,outcome==='success'?'paid':outcome)}assert.match(r.body.transactionId,/^SIM-/);assert.equal((await Order.findById(id)).paymentStatus,'paid');assert.equal((await authed('post',`/api/account/orders/${id}/payment`).send({outcome:'failed'})).body.paymentStatus,'paid');r=await authed('put',`/api/admin/orders/${id}`,admin).send({status:'processing'});assert.equal(r.status,200);assert.equal((await authed('put',`/api/admin/orders/${id}`,admin).send({status:'delivered'})).status,400);await authed('put','/api/account/cart').send({product:product.id,quantity:1,variant:'Standard'});r=await authed('post','/api/account/orders').send({...body,key:crypto.randomUUID(),method:'Cash on Delivery'});assert.equal(r.body.paymentStatus,'pending');assert.equal(r.body.paymentMode,'demo');assert.equal((await authed('post',`/api/account/orders/${r.body._id}/payment`).send({outcome:'success'})).status,400);assert.equal((await authed('get','/api/account/orders')).body.length,2);assert.equal((await authed('get','/api/admin/dashboard',admin)).body.orders,2)});
test('homepage tool collections link only to existing public products without adding categories',async()=>{const before=await Product.distinct('category');const r=await request(app).get('/api/catalog/collections');assert.equal(r.status,200);assert.equal(r.body[0].href,'/shop');assert.equal(new Set(r.body.map(c=>c.label)).size,r.body.length);assert.ok(r.body.some(c=>c.label==='Planners'));assert.ok(!r.body.some(c=>c.label==='Erasers'));for(const c of r.body){const url=new URL(c.href,'http://localhost');assert.equal(url.pathname,'/shop');const listing=await request(app).get('/api/products'+url.search);assert.equal(listing.status,200);assert.ok(listing.body.total>0,c.label+' must not be empty')}assert.deepEqual(await Product.distinct('category'),before)});

test('catalogue pagination returns each seeded product once even when sort values tie', async () => {
 const allIds = [];
 for (let page = 1; page <= Math.ceil(products.length / 12); page++) {
  const response = await request(app).get('/api/products').query({ page, sort: 'popular' });
  assert.equal(response.status, 200);
  assert.equal(response.body.total, products.length);
  allIds.push(...response.body.products.map(({ _id }) => _id));
 }
 assert.equal(new Set(allIds).size, products.length);
});
test('health check, configured CORS and authenticated preflight are deployment-ready',async()=>{
 const health=await request(app).get('/api/health');assert.equal(health.status,200);assert.equal(health.body.database,'connected');
 const allowed=(process.env.CLIENT_ORIGIN||'http://localhost:5173').split(',')[0];
 const preflight=await request(app).options('/api/account/cart').set('Origin',allowed).set('Access-Control-Request-Method','PUT').set('Access-Control-Request-Headers','authorization,content-type');
 assert.equal(preflight.status,204);assert.equal(preflight.headers['access-control-allow-origin'],allowed);
 assert.equal((await request(app).get('/api/products').set('Origin','https://untrusted.example')).status,403);
 assert.equal((await request(app).get('/api/products')).status,200);
});
test('idempotent production seed fills missing products and preserves prices, images, accounts and orders',async()=>{
 const {seedDemo}=await import('../src/seed/seed-demo.js');
 const previous={...process.env};Object.assign(process.env,{NODE_ENV:'production',ALLOW_DEMO_SEED:'true',DEMO_ADMIN_EMAIL:'seed-admin@test.demo',DEMO_ADMIN_PASSWORD:'PrivateSeedPassword123!',DEMO_CUSTOMER_EMAIL:'seed-customer@test.demo',DEMO_CUSTOMER_PASSWORD:'PrivateCustomerPassword123!'});
 try{
  const edited=await Product.findOne();await Product.updateOne({_id:edited.id},{$set:{price:55,stock:3,images:['/owner-image.webp']}});
  const missing=await Product.findOne({_id:{$ne:edited.id}});await Product.deleteOne({_id:missing.id});
  const orderCount=await Order.countDocuments();await seedDemo();
  const counts={products:await Product.countDocuments(),users:await User.countDocuments(),settings:await Setting.countDocuments()};
  const first=await Product.findById(edited.id).lean();const account=await User.findOne({email:process.env.DEMO_ADMIN_EMAIL}).lean();
  await seedDemo();assert.deepEqual({products:await Product.countDocuments(),users:await User.countDocuments(),settings:await Setting.countDocuments()},counts);
  assert.deepEqual(await Product.findById(edited.id).lean(),first);assert.equal(first.price,55);assert.deepEqual(first.images,['/owner-image.webp']);assert.equal(await Order.countDocuments(),orderCount);
  assert.equal((await User.findById(account._id)).password,account.password);assert.ok(await Product.exists({name:missing.name,category:missing.category}));
 }finally{for(const key of Object.keys(process.env))if(!(key in previous))delete process.env[key];Object.assign(process.env,previous)}
});
