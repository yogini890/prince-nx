import {readdir,readFile,stat} from 'node:fs/promises';
import {resolve,relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),publicDir=join(root,'public');
async function files(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]))).flat()}
const publicFiles=await files(publicDir),paths=new Set(publicFiles.map(p=>'/'+relative(publicDir,p).replaceAll('\\','/'))),references=new Set(['/logo.png','/placeholder.svg']);
for(const path of await files(join(root,'src'))){
  const content=await readFile(path,'utf8');
  for(const match of content.matchAll(/\/(?:images|promo|tools)\/[\w./-]+\.(?:webp|png|jpe?g|svg|mp4|webm)/g))references.add(match[0]);
  if(path.endsWith('HomeCategories.jsx'))for(const match of content.matchAll(/:\s*\['([\w-]+)'/g))references.add('/images/categories/'+match[1]+'.webp');
  if(path.endsWith('HomePromotions.jsx')){
    for(const match of content.matchAll(/name="([\w-]+)"/g))references.add('/promo/'+match[1]+'.png');
    for(const match of content.matchAll(/photos:\[([^\]]+)\]/g))for(const name of match[1].matchAll(/'([\w-]+)'/g))references.add('/promo/'+name[1]+'.png');
  }
}
for(const ref of references)if(!paths.has(ref))throw new Error('Missing or case-mismatched static asset: '+ref);
for(const path of publicFiles){if(!(await stat(path)).size)throw new Error('Empty public asset: '+path);if(process.argv.includes('--dist')){
  const deployed=resolve(root,'dist',relative(publicDir,path));
  if(!(await readFile(path)).equals(await readFile(deployed)))throw new Error('Built static asset differs: '+deployed);
}}
console.log(`Verified ${references.size} referenced asset paths and ${publicFiles.length} public files${process.argv.includes('--dist')?' copied unchanged into dist':''}. SVG/CSS artwork supplies the existing video fallback.`);
