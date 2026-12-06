import {randomBytes} from 'node:crypto';

// Only the model operations used by this demo are implemented. There is no
// database process, disk persistence, remote connection or new dependency.
const tables=new Map(),registry=new Map();let ready=false;
const copy=value=>structuredClone(value);
const id=()=>randomBytes(12).toString('hex');
const scalar=value=>value&&typeof value==='object'&&value._id?String(value._id):value;
function matches(row,filter={}){return Object.entries(filter).every(([key,wanted])=>{
 const value=row[key];
 if(wanted instanceof RegExp)return wanted.test(String(value||''));
 if(wanted&&typeof wanted==='object'&&!Array.isArray(wanted))return Object.entries(wanted).every(([op,target])=>{
  switch(op){case '$options':return true;case '$regex':return new RegExp(target,wanted.$options||'').test(String(value||''));case '$ne':return scalar(value)!==scalar(target);case '$lt':return value<target;case '$lte':return value<=target;case '$gt':return value>target;case '$gte':return value>=target;case '$in':return target.some(x=>scalar(x)===scalar(value));case '$exists':return (value!==undefined)===target;default:throw new Error('Unsupported memory filter: '+op)}
 });
 return Array.isArray(wanted)?JSON.stringify(value)===JSON.stringify(wanted):scalar(value)===scalar(wanted);
})}
function projection(row,fields){
 if(!fields)return row;const tokens=fields.split(/\s+/).filter(Boolean);
 if(tokens.every(x=>x.startsWith('-'))){for(const key of tokens)delete row[key.slice(1)];return row}
 return Object.fromEntries(Object.entries(row).filter(([key])=>key==='_id'||tokens.includes(key)));
}
function normalize(Model,data){
 const value=copy(data);
 if(Model.modelName==='Cart')value.items=(value.items||[]).map(i=>({...i,_id:i._id||id(),product:scalar(i.product)}));
 if(Model.modelName==='Wishlist')value.products=(value.products||[]).map(scalar);
 if(Model.modelName==='Order'){value.user=scalar(value.user);value.items=(value.items||[]).map(i=>({...i,_id:i._id||id(),product:scalar(i.product)}))}
 if(Model.modelName==='User')value.addresses=(value.addresses||[]).map(a=>({...a,_id:a._id||id()}));
 return value;
}
function persist(Model,document){
 const row=normalize(Model,document);row._id=row._id||id();
 for(const field of Model.unique){if(row[field]!==undefined&&Model.rows.some(r=>r._id!==row._id&&r[field]===row[field]))throw Object.assign(new Error('Duplicate value'),{code:11000})}
 const index=Model.rows.findIndex(r=>r._id===row._id);if(index<0)Model.rows.push(row);else Model.rows[index]=row;
 return copy(row);
}
async function populate(document,path,fields){
 if(path==='items.product')for(const item of document.items||[])item.product=await registry.get('Product').findById(scalar(item.product));
 else if(path==='products')document.products=(await Promise.all((document.products||[]).map(p=>registry.get('Product').findById(scalar(p))))).filter(Boolean);
 else if(path==='user')document.user=await registry.get('User').findById(scalar(document.user)).select(fields);
 else throw new Error('Unsupported memory population: '+path);
 return document;
}
class Query{
 constructor(Model,run){this.Model=Model;this.run=run;this.offset=0;this.maximum=Infinity;this.populations=[]}
 sort(order){this.order=order;return this}skip(n){this.offset=n;return this}limit(n){this.maximum=n;return this}select(fields){this.fields=fields;return this}lean(){this.plain=true;return this}populate(path,fields){this.populations.push([path,fields]);return this}
 async exec(){
  if(this.promise)return this.promise;
  this.promise=(async()=>{let result=await this.run();const array=Array.isArray(result);let rows=array?result:result?[result]:[];
   if(this.order)rows.sort((a,b)=>{for(const [key,direction] of Object.entries(this.order)){if(a[key]>b[key])return direction;if(a[key]<b[key])return -direction}return 0});
   rows=rows.slice(this.offset,this.offset+this.maximum);
   const output=[];for(const row of rows){const projected=projection(copy(row),this.fields);let doc=this.plain?projected:new this.Model(projected);for(const [path,fields] of this.populations)doc=await populate(doc,path,fields);output.push(doc)}
   return array?output:output[0]||null;
  })();return this.promise;
 }
 then(resolve,reject){return this.exec().then(resolve,reject)}catch(reject){return this.exec().catch(reject)}
}
function applyUpdate(row,update,insert=false){
 for(const [operator,values] of Object.entries(update)){
  if(operator==='$set'||operator==='$setOnInsert'&&insert)Object.assign(row,copy(values));
  else if(operator==='$inc')for(const [field,amount] of Object.entries(values))row[field]=(row[field]||0)+amount;
  else if(operator==='$unset')for(const field of Object.keys(values))delete row[field];
  else if(operator==='$setOnInsert')continue;
  else if(!operator.startsWith('$'))row[operator]=copy(values);
  else throw new Error('Unsupported memory update: '+operator);
 }
 return row;
}
function validId(value){if(!/^[a-f\d]{24}$/i.test(String(scalar(value))))throw Object.assign(new Error('Invalid ID'),{name:'CastError'});return scalar(value)}
function makeModel(name,defaults={},unique=[]){
 tables.set(name,[]);
 class Model{
  static modelName=name;static unique=unique;static get rows(){return tables.get(name)}
  constructor(data={}){Object.assign(this,copy(defaults),copy(data));this._id=this._id||id()}
  get id(){return this._id}
  async save(){const now=new Date();if(!this.createdAt)this.createdAt=now;this.updatedAt=now;const row=persist(Model,this);Object.assign(this,row);return this}
  async populate(path,fields){return populate(this,path,fields)}
  static find(filter={}){return new Query(Model,()=>Model.rows.filter(r=>matches(r,filter)))}
  static findOne(filter={}){return new Query(Model,()=>Model.rows.find(r=>matches(r,filter))||null)}
  static findById(value){return Model.findOne({_id:validId(value)})}
  static exists(filter){return Model.findOne(filter).select('_id').lean()}
  static async countDocuments(filter={}){return Model.rows.filter(r=>matches(r,filter)).length}
  static async distinct(field,filter={}){return [...new Set(Model.rows.filter(r=>matches(r,filter)).map(r=>r[field]))]}
  static async create(data){if(Array.isArray(data))return Model.insertMany(data);return new Model(data).save()}
  static async insertMany(data){const result=[];for(const row of data)result.push(await Model.create(row));return result}
  static async updateOne(filter,update,options={}){
   const existing=Model.rows.find(r=>matches(r,filter));
   if(!existing&&!options.upsert)return {matchedCount:0,modifiedCount:0};
   const row=existing?copy(existing):new Model(filter);applyUpdate(row,update,!existing);
   if(options.timestamps!==false){row.createdAt=row.createdAt||new Date();row.updatedAt=new Date()}
   const saved=persist(Model,row);return {matchedCount:existing?1:0,modifiedCount:existing?1:0,upsertedCount:existing?0:1,upsertedId:existing?null:saved._id};
  }
  static findOneAndUpdate(filter,update,options={}){return new Query(Model,async()=>{
   const before=Model.rows.find(r=>matches(r,filter));if(!before&&!options.upsert)return null;
   const previous=before?copy(before):null;await Model.updateOne(filter,update,options);
   return options.new?Model.rows.find(r=>matches(r,{_id:previous?._id||Model.rows.at(-1)._id})):previous;
  })}
  static findByIdAndUpdate(value,update,options={}){return Model.findOneAndUpdate({_id:validId(value)},update,options)}
  static async deleteOne(filter){const index=Model.rows.findIndex(r=>matches(r,filter));if(index<0)return {deletedCount:0};Model.rows.splice(index,1);return {deletedCount:1}}
  static findByIdAndDelete(value){return new Query(Model,async()=>{const row=Model.rows.find(r=>r._id===validId(value));if(row)await Model.deleteOne({_id:row._id});return row||null})}
  static async aggregate(pipeline){let rows=copy(Model.rows);for(const stage of pipeline){if(stage.$match)rows=rows.filter(r=>matches(r,stage.$match));else if(stage.$group){if(!rows.length)return [];const totals={_id:null};for(const [field,operation] of Object.entries(stage.$group)){if(field==='_id')continue;if(!operation.$sum)throw new Error('Unsupported aggregation');totals[field]=rows.reduce((sum,row)=>sum+Number(row[operation.$sum.slice(1)]||0),0)}rows=[totals]}else throw new Error('Unsupported aggregation stage')}return rows}
  static async init(){return Model}static async createIndexes(){return []}
 }
 registry.set(name,Model);return Model;
}
export const Product=makeModel('Product',{archived:false});
export const User=makeModel('User',{role:'customer',addresses:[]},['email']);
export const Cart=makeModel('Cart',{items:[]},['user']);
export const Wishlist=makeModel('Wishlist',{products:[]},['user']);
export const Order=makeModel('Order',{paymentMode:'demo',paymentStatus:'pending',status:'placed',stockReserved:false},['key']);
export const Setting=makeModel('Setting',{active:true});
export const memoryReady=()=>ready;
export const markMemoryReady=()=>{ready=true};
export function resetMemory(){for(const rows of tables.values())rows.length=0;ready=false}
