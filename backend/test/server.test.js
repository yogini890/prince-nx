import {test} from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {once} from 'node:events';import net from 'node:net';import {setTimeout as delay} from 'node:timers/promises';
test('production server boots, seeds, serves demo auth and enforces CORS with no MongoDB URI',async()=>{
 const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const env={...process.env,NODE_ENV:'production',DEMO_MODE:'true',PORT:String(port),CLIENT_ORIGIN:'https://prince-nx-web.onrender.com',JWT_SECRET:'server-demo-test-secret-more-than-32-characters',DEMO_ADMIN_EMAIL:'admin@princenx.demo',DEMO_ADMIN_PASSWORD:'PrivateAdminPassword123!',DEMO_CUSTOMER_EMAIL:'customer@princenx.demo',DEMO_CUSTOMER_PASSWORD:'PrivateCustomerPassword123!'};env.MONGODB_URI=''; // Prevent any private local .env from supplying a URI during this test.
 const child=spawn(process.execPath,['src/server.js'],{cwd:process.cwd(),env,stdio:['ignore','pipe','pipe']});let logs='';child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
 try{
  let response;for(let i=0;i<60;i++){if(child.exitCode!==null)throw new Error('Production entrypoint exited before readiness: '+logs);try{response=await fetch(`http://127.0.0.1:${port}/api/health`);if(response.ok)break}catch{}await delay(200)}
  assert.equal(response?.status,200);const h=await response.json();assert.equal(h.storage,'memory');assert.equal(h.database,'not-required');assert.match(logs,new RegExp(`0\\.0\\.0\\.0:${port}`));
  const products=await fetch(`http://127.0.0.1:${port}/api/products`,{headers:{Origin:env.CLIENT_ORIGIN}});assert.equal(products.headers.get('access-control-allow-origin'),env.CLIENT_ORIGIN);assert.equal((await products.json()).total,30);
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/products`,{headers:{Origin:'https://untrusted.example'}})).status,403);
  const login=await fetch(`http://127.0.0.1:${port}/api/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:env.DEMO_ADMIN_EMAIL,password:env.DEMO_ADMIN_PASSWORD})});assert.equal(login.status,200);assert.equal((await login.json()).user.role,'admin');
 }finally{if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited}}
});

