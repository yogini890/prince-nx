import {clientOrigins} from './config/environment.js';
import {catalogRouter} from './routes/catalog.js';
import {checkoutLock} from './middleware/checkoutLock.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {z} from 'zod';
import mongoose from 'mongoose';
import {Product,User,Cart,Wishlist,Order,Setting,storageKind,isStorageReady} from './models/index.js';
import {totals,transitions} from './controllers/commerce.js';
export const app=express();
// Render's edge proxy provides the client IP used by the authentication limiter.
app.set('trust proxy', 1);
const allowedOrigins=clientOrigins();
app.use(helmet(),cors({origin(origin,callback){
  if(!origin||allowedOrigins.includes(origin))return callback(null,true);
  callback(Object.assign(new Error('Origin is not allowed'),{status:403}));
},methods:['GET','POST','PUT','DELETE','OPTIONS'],allowedHeaders:['Content-Type','Authorization']}),express.json({limit:'1mb'}));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const wrap=fn=>async(req,res,next)=>{try{await fn(req,res)}catch(e){next(e)}};

async function protect(req,res,next){try{req.user=jwt.verify((req.headers.authorization||'').replace('Bearer ',''),process.env.JWT_SECRET);const u=await User.findById(req.user.id);if(!u)fail('Please log in',401);req.user={id:u.id,role:u.role};next()}catch(e){res.status(401).json({message:'Please log in again'})}}
const admin=(req,res,next)=>req.user.role==='admin'?next():res.status(403).json({message:'Admin access required'});
const publicUser=u=>({id:u.id,name:u.name,email:u.email,role:u.role,addresses:u.addresses});
app.get('/api/health', async (req, res) => {
  if(storageKind==='memory')return res.status(isStorageReady()?200:503).json({status:isStorageReady()?'ok':'unavailable',storage:'memory',database:'not-required',resetsOnRestart:true});
  try {
    if (mongoose.connection.readyState !== 1) throw new Error('MongoDB disconnected');
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 });
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error('Database health check failed:', error.message);
    res.status(503).json({ status: 'unavailable', database: 'unavailable' });
  }
});
app.post('/api/auth/:action',rateLimit({windowMs:60000,limit:30}),wrap(async(req,res)=>{const {email,password,name}=z.object({email:z.string().email().transform(s=>s.toLowerCase()),password:z.string().min(8).max(100),name:z.string().min(2).optional()}).parse(req.body);let u;if(req.params.action==='register'){if(!name)fail('Name required');u=await User.create({email,name,password:await bcrypt.hash(password,12)})}else if(req.params.action==='login'){u=await User.findOne({email});if(!u||!await bcrypt.compare(password,u.password))fail('Invalid email or password',401)}else fail('Unknown action',404);res.json({user:publicUser(u),token:jwt.sign({id:u.id},process.env.JWT_SECRET,{expiresIn:'8h'})})}));
app.get('/api/products',wrap(async(req,res)=>{const {search='',category,brand,maxPrice,sort='new',page=1}=req.query;const q={archived:false};if(search)q.name={$regex:String(search).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$options:'i'};if(category)q.category=category;if(brand)q.brand=brand;if(maxPrice)q.price={$lte:Number(maxPrice)};const p=Math.max(1,parseInt(page)||1),limit=12;res.json({products:await Product.find(q).sort(sort==='price-asc'?{price:1,_id:1}:sort==='price-desc'?{price:-1,_id:1}:sort==='popular'?{bestseller:-1,_id:1}:{createdAt:-1,_id:-1}).skip((p-1)*limit).limit(limit),total:await Product.countDocuments(q),page:p,pages:Math.ceil(await Product.countDocuments(q)/limit)})}));
app.get('/api/products/:id',wrap(async(req,res)=>{const p=await Product.findOne({_id:req.params.id,archived:false});if(!p)fail('Product not found',404);res.json(p)}));
app.use('/api/catalog',catalogRouter);
app.get('/api/settings',wrap(async(req,res)=>res.json(await Setting.find({active:true}))));
app.use('/api/account',protect);
app.get('/api/account/me',wrap(async(req,res)=>res.json(publicUser(await User.findById(req.user.id)))));
app.put('/api/account/me',wrap(async(req,res)=>{const data=z.object({name:z.string().min(2),addresses:z.array(z.object({name:z.string(),phone:z.string(),line:z.string(),city:z.string(),pincode:z.string()})).max(10)}).parse(req.body);res.json(publicUser(await User.findByIdAndUpdate(req.user.id,data,{new:true})))}));
app.get('/api/account/cart',wrap(async(req,res)=>res.json(await Cart.findOne({user:req.user.id}).populate('items.product')||{items:[]})));
app.put('/api/account/cart',wrap(async(req,res)=>{const data=z.object({product:z.string(),quantity:z.number().int().min(0).max(99),variant:z.string().default('Standard')}).parse(req.body);const p=await Product.findById(data.product);if(!p||p.archived)fail('Product unavailable');if(data.quantity>p.stock)fail('Insufficient stock');if(!p.variants.includes(data.variant))fail('Choose a valid variant');let c=await Cart.findOne({user:req.user.id})||new Cart({user:req.user.id,items:[]});c.items=c.items.filter(i=>!(String(i.product)===p.id&&i.variant===data.variant));if(data.quantity)c.items.push({product:p.id,quantity:data.quantity,variant:data.variant});await c.save();res.json(await c.populate('items.product'))}));
app.get('/api/account/wishlist',wrap(async(req,res)=>res.json(await Wishlist.findOne({user:req.user.id}).populate('products')||{products:[]})));
app.post('/api/account/wishlist/:id',wrap(async(req,res)=>{if(!await Product.exists({_id:req.params.id,archived:false}))fail('Product unavailable');let w=await Wishlist.findOne({user:req.user.id})||new Wishlist({user:req.user.id,products:[]});w.products=w.products.some(x=>String(x)===req.params.id)?w.products.filter(x=>String(x)!==req.params.id):[...w.products,req.params.id];await w.save();res.json(await w.populate('products'))}));
app.post('/api/account/orders',checkoutLock,wrap(async(req,res)=>{const data=z.object({key:z.string().uuid(),method:z.enum(['Demo UPI','Demo Card','Cash on Delivery']),coupon:z.string().optional(),address:z.object({name:z.string().min(2),phone:z.string().regex(/^\d{10}$/),line:z.string().min(5),city:z.string().min(2),pincode:z.string().regex(/^\d{6}$/)})}).parse(req.body);const existing=await Order.findOne({key:data.key});if(existing){if(String(existing.user)!==req.user.id)fail('Invalid checkout key');return res.json(existing)}const cart=await Cart.findOne({user:req.user.id}).populate('items.product');if(!cart?.items.length)fail('Your cart is empty');const items=cart.items.map(i=>{if(!i.product||i.product.archived||i.product.stock<i.quantity)fail('A product has insufficient stock');return {product:i.product.id,name:i.product.name,price:i.product.price,quantity:i.quantity,variant:i.variant}});const coupon=data.coupon?await Setting.findOne({kind:'coupon',name:data.coupon,active:true}):null;if(data.coupon&&!coupon)fail('Invalid coupon');const order=await Order.create({user:req.user.id,key:data.key,items,address:data.address,method:data.method,...totals(items,coupon)});const reserved=[];try{for(const i of items){const r=await Product.updateOne({_id:i.product,stock:{$gte:i.quantity}},{$inc:{stock:-i.quantity}});if(!r.modifiedCount)fail('Stock changed. Please try again');reserved.push(i);await Order.updateOne({_id:order.id},{$set:{stockReserved:true}})}await Cart.updateOne({user:req.user.id},{$set:{items:[]}});res.json(await Order.findById(order.id))}catch(e){for(const i of reserved)await Product.updateOne({_id:i.product},{$inc:{stock:i.quantity}});await Order.deleteOne({_id:order.id});throw e}}));
app.get('/api/account/orders',wrap(async(req,res)=>res.json(await Order.find({user:req.user.id}).sort({createdAt:-1}))));
app.get('/api/account/orders/:id',wrap(async(req,res)=>{const o=await Order.findOne({_id:req.params.id,user:req.user.id});if(!o)fail('Order not found',404);res.json(o)}));
app.post('/api/account/orders/:id/payment',wrap(async(req,res)=>{const {outcome}=z.object({outcome:z.enum(['success','failed','cancelled'])}).parse(req.body);const o=await Order.findOne({_id:req.params.id,user:req.user.id});if(!o)fail('Order not found',404);if(o.method==='Cash on Delivery')fail('COD payment remains pending');if(o.status==='cancelled')fail('Order is cancelled');if(o.paymentStatus==='paid')return res.json(o);const updated=await Order.findOneAndUpdate({_id:o.id,paymentStatus:{$ne:'paid'}},{$set:{paymentStatus:outcome==='success'?'paid':outcome,transactionId:outcome==='success'?`SIM-${crypto.randomUUID()}`:undefined}},{new:true});res.json(updated||await Order.findById(o.id))}));
app.use('/api/admin',protect,admin);
app.get('/api/admin/dashboard',wrap(async(req,res)=>res.json({orders:await Order.countDocuments(),demoSales:(await Order.aggregate([{$match:{paymentStatus:'paid'}},{$group:{_id:null,total:{$sum:'$total'}}}]))[0]?.total||0,customers:await User.countDocuments({role:'customer'}),lowStock:await Product.countDocuments({stock:{$lt:10},archived:false})})));
app.get('/api/admin/products',wrap(async(req,res)=>res.json(await Product.find().sort({createdAt:-1}))));
const productSchema=z.object({name:z.string().min(2),description:z.string().min(5),category:z.string().min(1),brand:z.string().min(1),images:z.array(z.string().regex(/^(https?:\/\/|\/)/)).min(1),price:z.number().min(1),mrp:z.number().min(1),stock:z.number().int().min(0),variants:z.array(z.string().min(1)).min(1),archived:z.boolean().optional(),bestseller:z.boolean().optional(),specifications:z.record(z.string(),z.string()).optional()}).refine(p=>p.mrp>=p.price,'MRP must be at least selling price');
app.post('/api/admin/products',wrap(async(req,res)=>res.json(await Product.create(productSchema.parse(req.body)))));
app.put('/api/admin/products/:id',wrap(async(req,res)=>res.json(await Product.findByIdAndUpdate(req.params.id,productSchema.parse(req.body),{new:true}))));
app.get('/api/admin/orders',wrap(async(req,res)=>{const orders=await Order.find().populate('user','name email').sort({createdAt:-1});const s=String(req.query.search||'').toLowerCase();res.json(orders.filter(o=>`${o.id} ${o.user?.email} ${o.user?.name}`.toLowerCase().includes(s)))}));
app.put('/api/admin/orders/:id',wrap(async(req,res)=>{const o=await Order.findById(req.params.id);if(!o)fail('Order not found',404);if(!transitions[o.status].includes(req.body.status))fail('Invalid status transition');if(req.body.status!=='cancelled'&&o.method!=='Cash on Delivery'&&o.paymentStatus!=='paid')fail('Payment must succeed before fulfilment');const changed=await Order.findOneAndUpdate({_id:o.id,status:o.status},{$set:{status:req.body.status}},{new:true});if(!changed)fail('Order changed; reload');if(req.body.status==='cancelled'&&o.stockReserved){for(const i of o.items)await Product.updateOne({_id:i.product},{$inc:{stock:i.quantity}});changed.stockReserved=false;await changed.save()}res.json(changed)}));
app.get('/api/admin/customers',wrap(async(req,res)=>res.json(await User.find({role:'customer'}).select('-password'))));
app.get('/api/admin/settings',wrap(async(req,res)=>res.json(await Setting.find())));
app.post('/api/admin/settings',wrap(async(req,res)=>res.json(await Setting.create(z.object({kind:z.enum(['category','brand','banner','coupon']),name:z.string().min(1),value:z.string(),active:z.boolean()}).parse(req.body)))));
app.delete('/api/admin/settings/:id',wrap(async(req,res)=>{await Setting.findByIdAndDelete(req.params.id);res.json({ok:true})}));
app.use((err,req,res,next)=>res.status(err.code===11000?409:err.name==='ZodError'?400:err.name==='CastError'?400:err.status||500).json({message:err.code===11000?'Already exists. Refresh and try again.':err.name==='ZodError'?err.issues.map(i=>i.message).join(', '):err.status?err.message:'Unable to complete request'}));






