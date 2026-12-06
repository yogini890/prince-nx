import {test} from 'node:test';import assert from 'node:assert/strict';import {clientOrigins,validateEnvironment} from '../src/config/environment.js';
const production={NODE_ENV:'production',DEMO_MODE:'true',JWT_SECRET:'test-only-long-secret-over-32-characters',CLIENT_ORIGIN:'https://prince-nx-web.onrender.com',PORT:'10000'};
test('production startup validates exact CORS origins, secrets and dynamic PORT',()=>{
 assert.equal(validateEnvironment(production).port,10000);assert.deepEqual(clientOrigins(production),[production.CLIENT_ORIGIN]);
 for(const CLIENT_ORIGIN of ['','*','https://site.example/path','https://site.example/','http://localhost:5173'])assert.throws(()=>clientOrigins({...production,CLIENT_ORIGIN}));
 assert.throws(()=>validateEnvironment({...production,JWT_SECRET:''}));assert.equal(validateEnvironment({...production,MONGODB_URI:''}).port,10000);assert.throws(()=>validateEnvironment({...production,DEMO_MODE:'invalid'}));assert.throws(()=>validateEnvironment({...production,PORT:'NaN'}));
});

