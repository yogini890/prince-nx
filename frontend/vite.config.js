import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {resolveApiBase} from './src/services/api-config.js';
export default defineConfig(({command,mode})=>{
  const env=loadEnv(mode,process.cwd(),'');
  if(command==='build') resolveApiBase(env.VITE_API_URL,{production:true});
  return {plugins:[react(),tailwindcss()],server:{port:5173,strictPort:true,proxy:{'/api':{target:'http://127.0.0.1:5000',changeOrigin:true}}}};
});
