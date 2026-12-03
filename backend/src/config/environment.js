export function clientOrigins(env=process.env) {
  const production=env.NODE_ENV==='production';
  const raw=env.CLIENT_ORIGIN || (production?'':'http://localhost:5173,http://127.0.0.1:5173');
  const origins=raw.split(',').map(x=>x.trim()).filter(Boolean);
  if(!origins.length)throw new Error('Set CLIENT_ORIGIN to the exact deployed frontend HTTPS origin.');
  for(const origin of origins){
    let url;try{url=new URL(origin)}catch{throw new Error('CLIENT_ORIGIN contains an invalid origin.')}
    if(url.origin!==origin||!['http:','https:'].includes(url.protocol)||url.username||url.password||production&&(url.protocol!=='https:'||/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname)))throw new Error('CLIENT_ORIGIN must contain exact origins without paths or trailing slashes; production requires public HTTPS origins.');
  }
  return origins;
}
export function validateEnvironment(env=process.env){
  if(!env.JWT_SECRET||env.JWT_SECRET.length<32)throw new Error('Set JWT_SECRET to a random secret of at least 32 characters.');
  if(!/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI||''))throw new Error('Set MONGODB_URI to the MongoDB Atlas connection URI, including a database name.');
  if(env.NODE_ENV==='production'&&/replace|change-before|local-demo-only/.test(env.JWT_SECRET))throw new Error('Replace the example JWT_SECRET before deployment.');
  const port=Number(env.PORT||5000);if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be a valid TCP port.');
  clientOrigins(env);return {port};
}
