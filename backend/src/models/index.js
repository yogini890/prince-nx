import mongoose from 'mongoose';
const {Schema,model}=mongoose;
export const Product=model('Product',new Schema({name:String,description:String,category:String,brand:String,images:[String],price:Number,mrp:Number,stock:Number,variants:[String],specifications:{type:Map,of:String},archived:{type:Boolean,default:false},bestseller:Boolean},{timestamps:true}));
export const User=model('User',new Schema({name:String,email:{type:String,unique:true},password:String,role:{type:String,default:'customer'},addresses:[{name:String,phone:String,line:String,city:String,pincode:String}]},{timestamps:true}));
export const Cart=model('Cart',new Schema({user:{type:Schema.Types.ObjectId,unique:true},items:[{product:{type:Schema.Types.ObjectId,ref:'Product'},quantity:Number,variant:String}]}));
export const Wishlist=model('Wishlist',new Schema({user:{type:Schema.Types.ObjectId,unique:true},products:[{type:Schema.Types.ObjectId,ref:'Product'}]}));
export const Order=model('Order',new Schema({user:{type:Schema.Types.ObjectId,ref:'User'},key:{type:String,unique:true},items:[{product:Schema.Types.ObjectId,name:String,price:Number,quantity:Number,variant:String}],address:Object,subtotal:Number,discount:Number,delivery:Number,total:Number,paymentMode:{type:String,default:'demo'},method:String,paymentStatus:{type:String,default:'pending'},transactionId:String,status:{type:String,default:'placed'},stockReserved:{type:Boolean,default:false}},{timestamps:true}));
export const Setting=model('Setting',new Schema({kind:String,name:String,value:String,active:{type:Boolean,default:true}}));
