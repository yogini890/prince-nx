import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
export default function ViewportReveals(){const {pathname}=useLocation();useEffect(()=>{
 const media=window.matchMedia('(prefers-reduced-motion: reduce)');
 if(media.matches||!('IntersectionObserver' in window))return;
 const seen=new WeakSet();const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting){target.classList.add('reveal-once');observer.unobserve(target)}}),{threshold:0.08});
 function scan(){document.querySelectorAll('.section,.editorial,.product,[data-viewport-reveal]').forEach(el=>{if(!seen.has(el)){seen.add(el);observer.observe(el)}})}
 scan();const mutations=new MutationObserver(scan);mutations.observe(document.getElementById('root'),{childList:true,subtree:true});
 const stop=()=>{if(media.matches){observer.disconnect();document.querySelectorAll('.reveal-once').forEach(el=>el.classList.remove('reveal-once'))}};media.addEventListener('change',stop);
 return()=>{observer.disconnect();mutations.disconnect();media.removeEventListener('change',stop)};
 },[pathname]);return null}
