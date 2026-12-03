import 'dotenv/config';
import mongoose from 'mongoose';
import {connectDatabase} from './config/database.js';
import {validateEnvironment} from './config/environment.js';
import {app} from './app.js';
const {port}=validateEnvironment();
let mongo,server;
if(process.argv.includes('--demo')){
  const {startDemoDatabase}=await import('./config/local-demo.js');
  mongo=await startDemoDatabase();
}
try{
  await connectDatabase();
  if(mongo){const {seedDemo}=await import('./seed/seed-demo.js');await seedDemo()}
  server=await new Promise((resolve,reject)=>{
    const listener=app.listen(port,'0.0.0.0',()=>resolve(listener));listener.once('error',reject);
  });
  console.log(`PRINCE NX API listening on 0.0.0.0:${port} (MongoDB connected)`);
}catch{
  console.error('Startup failed. Check PORT, CLIENT_ORIGIN, JWT_SECRET and MongoDB Atlas credentials/network access.');
  await mongoose.disconnect();await mongo?.stop();process.exitCode=1;
}
async function shutdown(){
  const deadline=setTimeout(()=>process.exit(1),10000);deadline.unref();
  if(server)await new Promise(resolve=>server.close(resolve));
  await mongoose.disconnect();await mongo?.stop();clearTimeout(deadline);process.exit(0);
}
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
