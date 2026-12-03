import React from 'react';
export default function Photo({src,loading='lazy',sizes='(max-width:650px) 45vw, (max-width:1000px) 30vw, 24vw',...props}){
 let srcSet;
 if(src?.startsWith('https://images.unsplash.com/')){srcSet=[360,640,960].map(width=>{const url=new URL(src);url.searchParams.set('w',width);url.searchParams.set('q','80');return `${url} ${width}w`}).join(', ')}
 return <img src={src} srcSet={srcSet} sizes={srcSet?sizes:undefined} loading={loading} decoding="async" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.removeAttribute('srcset');e.currentTarget.src='/placeholder.svg'}} {...props}/>;
}
