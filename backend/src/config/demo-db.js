import 'dotenv/config';
import {MongoMemoryServer} from 'mongodb-memory-server';
import {mkdir} from 'node:fs/promises';import {resolve} from 'node:path';
if(process.env.NODE_ENV==='production')throw new Error('Local demo database is development-only');
const dbPath=resolve('.demo-mongo');await mkdir(dbPath,{recursive:true});
const mongo=await MongoMemoryServer.create({instance:{port:27017,dbPath,storageEngine:'wiredTiger'}});
console.log('Local MongoDB running on 127.0.0.1:27017; data persists in backend/.demo-mongo. Keep this terminal open.');
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await mongo.stop();process.exit(0)});
