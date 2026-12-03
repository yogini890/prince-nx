import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import net from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';
import {MongoMemoryServer} from 'mongodb-memory-server';

test('production entrypoint uses environment PORT, accepts health checks and enforces deployed CORS',async()=>{
 const mongo=await MongoMemoryServer.create();const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const child=spawn(process.execPath,['src/server.js'],{cwd:process.cwd(),env:{...process.env,NODE_ENV:'production',PORT:String(port),MONGODB_URI:mongo.getUri('render-entrypoint-test'),CLIENT_ORIGIN:'https://prince-nx-web.onrender.com',JWT_SECRET:'isolated-server-test-secret-at-least-32-characters',ALLOW_DEMO_SEED:'false'},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',b=>{logs+=b});child.stderr.on('data',b=>{logs+=b});
 try{
  let response;
  for(let attempt=0;attempt<60;attempt++){
   if(child.exitCode!==null)throw new Error('Production entrypoint exited before readiness.');
   try{response=await fetch(`http://127.0.0.1:${port}/api/health`);if(response.ok)break}catch{}
   await delay(200);
  }
  assert.equal(response?.status,200);assert.equal((await response.json()).database,'connected');assert.match(logs,new RegExp(`0\\.0\\.0\\.0:${port}`));
  const allowed=await fetch(`http://127.0.0.1:${port}/api/products`,{headers:{Origin:'https://prince-nx-web.onrender.com'}});assert.equal(allowed.status,200);assert.equal(allowed.headers.get('access-control-allow-origin'),'https://prince-nx-web.onrender.com');
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/products`,{headers:{Origin:'http://localhost:5173'}})).status,403);
 }finally{if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited}await mongo.stop()}
});
