import 'dotenv/config';
import mongoose from 'mongoose';
import {connectDatabase} from './config/database.js';
import {validateEnvironment} from './config/environment.js';
import {app} from './app.js';
import {storageKind} from './models/index.js';
const {port}=validateEnvironment();let demo,server;
try{
 if(storageKind==='memory'||process.argv.includes('--demo')){
  const {startDemoDatabase}=await import('./config/local-demo.js');demo=await startDemoDatabase();
 }
 if(storageKind!=='memory'){
  await connectDatabase();if(demo){const {seedDemo}=await import('./seed/seed-demo.js');await seedDemo()}
 }
 server=await new Promise((resolve,reject)=>{const listener=app.listen(port,'0.0.0.0',()=>resolve(listener));listener.once('error',reject)});
 console.log(`PRINCE NX API listening on 0.0.0.0:${port} (${storageKind==='memory'?'in-memory demo; all changes reset on restart':'MongoDB connected'})`);
}catch{
 console.error('Startup failed. Check PORT, CLIENT_ORIGIN, JWT_SECRET and demo account configuration (or MONGODB_URI for optional MongoDB mode).');
 await mongoose.disconnect();await demo?.stop();process.exitCode=1;
}
async function shutdown(){const deadline=setTimeout(()=>process.exit(1),10000);deadline.unref();if(server)await new Promise(resolve=>server.close(resolve));await mongoose.disconnect();await demo?.stop();clearTimeout(deadline);process.exit(0)}
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
