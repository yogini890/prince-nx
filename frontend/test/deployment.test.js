import {test} from 'node:test';import assert from 'node:assert/strict';import {resolveApiBase} from '../src/services/api-config.js';
test('production API configuration requires public HTTPS and an API path',()=>{
 for(const value of ['',undefined,'http://localhost:5000/api','http://example.com/api','https://example.com/','https://example.com/api?token=x','https://user:pass@example.com/api'])assert.throws(()=>resolveApiBase(value,{production:true}));
 assert.equal(resolveApiBase('https://prince-nx-api.onrender.com/api/',{production:true}),'https://prince-nx-api.onrender.com/api');
 assert.equal(resolveApiBase(''),' /api'.trim());
});
