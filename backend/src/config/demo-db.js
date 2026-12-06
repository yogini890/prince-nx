import 'dotenv/config';
import {startDemoDatabase} from './local-demo.js';
if(process.env.NODE_ENV==='production'&&process.env.DEMO_MODE!=='true')throw new Error('Standalone local MongoDB helper is development-only.');
const demo=await startDemoDatabase();
console.log(demo.kind==='memory'?'In-process demo data ready. Run npm start to serve the API in its own process; this helper does not share memory between processes.':'Local MongoDB helper running. Keep this terminal open.');
if(demo.kind==='memory')await demo.stop();
else for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await demo.stop();process.exit(0)});
