import 'dotenv/config';
import mongoose from 'mongoose';
import {readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,relative} from 'node:path';
import {products} from '../src/seed/data.js';
import {toolCollections} from '../src/routes/catalog.js';
import {connectDatabase} from '../src/config/database.js';
import {Product} from '../src/models/index.js';
const publicDir=fileURLToPath(new URL('../../frontend/public/',import.meta.url));
async function files(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]))).flat()}
const available=new Set((await files(publicDir)).map(f=>'/'+relative(publicDir,f).replaceAll('\\','/')));
let catalog=products;
if(process.argv.includes('--database')){await connectDatabase();catalog=await Product.find().select('name images').lean()}
try{
 const refs=[...catalog.flatMap(p=>p.images||[]),...toolCollections.map(c=>c.image).filter(Boolean)];
 const remote=[];
 for(const ref of refs){
  if(ref.startsWith('/')){if(!available.has(ref))throw new Error('Missing or case-mismatched catalogue asset: '+ref)}
  else if(!ref.startsWith('https://'))throw new Error('Catalogue image must be a local asset or HTTPS URL.');
  else remote.push(ref);
 }
 if(process.argv.includes('--remote'))for(const url of new Set(remote)){
  const response=await fetch(url,{method:'GET',signal:AbortSignal.timeout(15000)});
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw new Error('An external catalogue image is unavailable; review stored references.');
  await response.body?.cancel();
 }
 console.log(`Verified ${catalog.length} ${process.argv.includes('--database')?'database':'seed'} products and ${refs.length} image references (${new Set(remote).size} external URLs${process.argv.includes('--remote')?', fetched successfully':', not fetched'}).`);
}finally{await mongoose.disconnect()}
