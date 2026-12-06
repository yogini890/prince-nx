import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import request from 'supertest';
process.env.DEMO_MODE='true';process.env.NODE_ENV='development';process.env.JWT_SECRET='memory-tests-only-secret-at-least-32-characters';
const {app}=await import('../src/app.js');const {startDemoDatabase}=await import('../src/config/local-demo.js');
const {Product,Order,User}=await import('../src/models/index.js');
let demo,customer,admin,product;
const auth=(method,path,token=customer)=>request(app)[method](path).set('Authorization','Bearer '+token);
const address={name:'Demo Visitor',phone:'9999999999',line:'Fictitious sample address',city:'Demo City',pincode:'400001'};
before(async()=>{demo=await startDemoDatabase();customer=(await request(app).post('/api/auth/login').send({email:'customer@princenx.demo',password:'PrinceDemo123!'})).body.token;admin=(await request(app).post('/api/auth/login').send({email:'admin@princenx.demo',password:'PrinceDemo123!'})).body.token;product=await Product.findOne({stock:30})});
after(async()=>{await demo.stop()});
test('memory startup automatically loads catalogue, categories and demo accounts without MongoDB',async()=>{
 assert.ok(customer);assert.ok(admin);const h=await request(app).get('/api/health');assert.equal(h.status,200);assert.equal(h.body.storage,'memory');assert.equal(h.body.resetsOnRestart,true);
 const list=await request(app).get('/api/products');assert.equal(list.body.total,30);assert.equal(list.body.products.length,12);
 const settings=await request(app).get('/api/settings');assert.equal(settings.body.filter(s=>s.kind==='category').length,6);
 const collections=await request(app).get('/api/catalog/collections');assert.ok(collections.body.some(c=>c.label==='Pens'));
 const pageIds=[];for(let page=1;page<=3;page++)pageIds.push(...(await request(app).get('/api/products?page='+page)).body.products.map(p=>p._id));assert.equal(new Set(pageIds).size,30);
 const filtered=await request(app).get('/api/products?category=Notebooks&search=Sage&maxPrice=99');assert.equal(filtered.body.total,1);
 assert.equal((await request(app).get('/api/products/'+product.id)).body.name,product.name);
});
test('registration, role protection, saved profile and wishlist work in memory',async()=>{
 let r=await request(app).post('/api/auth/register').send({name:'New Demo',email:'new@example.demo',password:'NewPassword123!'});assert.equal(r.status,200);
 assert.equal((await request(app).post('/api/auth/register').send({name:'New Demo',email:'new@example.demo',password:'NewPassword123!'})).status,409);
 assert.equal((await auth('get','/api/admin/dashboard')).status,403);
 r=await auth('put','/api/account/me').send({name:'Demo Visitor',addresses:[address]});assert.equal(r.body.addresses[0].city,address.city);
 r=await auth('post','/api/account/wishlist/'+product.id);assert.equal(r.body.products[0]._id,product.id);
 r=await auth('post','/api/account/wishlist/'+product.id);assert.equal(r.body.products.length,0);
 assert.equal((await request(app).post('/api/auth/login').send({email:'customer@princenx.demo',password:'wrong-password'})).status,401);
});
test('cart, server totals, checkout idempotency and simulated payment retry preserve one in-memory order',async()=>{
 let r=await auth('put','/api/account/cart').send({product:product.id,quantity:2,variant:'Standard'});assert.equal(r.status,200);assert.equal(r.body.items[0].product.name,product.name);
 assert.equal((await auth('get','/api/account/cart')).body.items[0].quantity,2);
 const body={key:crypto.randomUUID(),method:'Demo UPI',address,coupon:'WELCOME10'};
 r=await auth('post','/api/account/orders').send(body);assert.equal(r.status,200);const order=r.body;const subtotal=product.price*2,discount=Math.round(subtotal*.1);assert.equal(order.total,subtotal-discount+(subtotal-discount>=499?0:49));assert.equal(order.paymentMode,'demo');
 assert.equal((await auth('post','/api/account/orders').send(body)).body._id,order._id);assert.equal(await Order.countDocuments(),1);assert.equal((await auth('get','/api/account/cart')).body.items.length,0);
 for(const outcome of ['failed','cancelled','success']){r=await auth('post',`/api/account/orders/${order._id}/payment`).send({outcome});assert.equal(r.status,200);assert.equal(r.body.paymentStatus,outcome==='success'?'paid':outcome)}
 assert.match(r.body.transactionId,/^SIM-/);assert.equal((await auth('post',`/api/account/orders/${order._id}/payment`).send({outcome:'failed'})).body.paymentStatus,'paid');
 assert.equal((await auth('get','/api/account/orders')).body.length,1);assert.equal((await auth('get','/api/account/orders/'+order._id)).body.paymentStatus,'paid');
 const dashboard=await auth('get','/api/admin/dashboard',admin);assert.equal(dashboard.body.orders,1);assert.equal(dashboard.body.demoSales,order.total);
 const adminOrders=await auth('get','/api/admin/orders?search=customer@',admin);assert.equal(adminOrders.body[0].user.email,'customer@princenx.demo');
 assert.equal((await auth('put','/api/admin/orders/'+order._id,admin).send({status:'delivered'})).status,400);
 for(const status of ['processing','shipped','delivered'])assert.equal((await auth('put','/api/admin/orders/'+order._id,admin).send({status})).body.status,status);
});
test('COD, stock validation, cancellation and customer ownership remain correct',async()=>{
 const initial=(await Product.findById(product.id)).stock;
 assert.equal((await auth('put','/api/account/cart').send({product:product.id,quantity:99,variant:'Standard'})).status,400);
 await auth('put','/api/account/cart').send({product:product.id,quantity:1,variant:'Standard'});
 let r=await auth('post','/api/account/orders').send({key:crypto.randomUUID(),method:'Cash on Delivery',address});assert.equal(r.status,200);const order=r.body;assert.equal(order.paymentStatus,'pending');
 assert.equal((await auth('post',`/api/account/orders/${order._id}/payment`).send({outcome:'success'})).status,400);
 const foreign=(await request(app).post('/api/auth/login').send({email:'new@example.demo',password:'NewPassword123!'})).body.token;assert.equal((await auth('get','/api/account/orders/'+order._id,foreign)).status,404);
 assert.equal((await auth('put','/api/admin/orders/'+order._id,admin).send({status:'cancelled'})).body.status,'cancelled');assert.equal((await Product.findById(product.id)).stock,initial);
 assert.equal((await auth('put','/api/admin/orders/'+order._id,admin).send({status:'processing'})).status,400);
});
test('demo admin product, customer and setting management updates live data',async()=>{
 const body={name:'Demo Drawing Set',description:'Sample demo product',category:'Art & Craft',brand:'Studio NX',images:['/images/products/brushes.webp'],price:100,mrp:150,stock:2,variants:['Standard'],specifications:{Contents:'1 set'}};
 let r=await auth('post','/api/admin/products',admin).send(body);assert.equal(r.status,200);const id=r.body._id;
 r=await auth('put','/api/admin/products/'+id,admin).send({...body,price:90,archived:true});assert.equal(r.body.archived,true);assert.equal((await request(app).get('/api/products/'+id)).status,404);
 r=await auth('post','/api/admin/settings',admin).send({kind:'banner',name:'Art edit',value:'A demo banner',active:true});assert.equal(r.status,200);
 assert.ok((await request(app).get('/api/settings')).body.some(s=>s.name==='Art edit'));assert.equal((await auth('delete','/api/admin/settings/'+r.body._id,admin)).status,200);
 const customers=await auth('get','/api/admin/customers',admin);assert.ok(customers.body.length>=2);assert.ok(customers.body.every(u=>!u.password));
 assert.equal((await auth('get','/api/admin/products',admin)).body.length,31);
});
test('reinitializing the demo clears changed records and restores the original sample catalogue',async()=>{
 await startDemoDatabase();assert.equal(await Product.countDocuments(),30);assert.equal(await Order.countDocuments(),0);assert.equal(await User.countDocuments(),2);
 assert.equal((await auth('get','/api/account/me')).status,401);assert.equal((await request(app).get('/api/products')).body.total,30);
});
