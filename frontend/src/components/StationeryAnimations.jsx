import React, {useId, useState} from 'react';
import {useLocation} from 'react-router-dom';
import './StationeryAnimations.css';

// Native CSS timelines run once. Remount only the artwork to replay without
// moving focus off the persistent button. SVGs are purely decorative.
function AnimationFrame({label, children, kind}) {
  const [run, setRun] = useState(0);
  return <div className={`nx-animation nx-animation--${kind}`}>
    <svg key={run} viewBox="0 0 220 90" width="220" height="90" aria-hidden="true" focusable="false">{children}</svg>
    <button type="button" className="nx-replay" aria-label={`Replay ${label} animation`} title={`Replay ${label} animation`} onClick={()=>setRun(n=>n+1)}>
      <svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true" focusable="false"><path d="M4 7a6 6 0 1 1-1 5M4 3v4h4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
  </div>;
}
function Pencil({sharp=false}) {
  return <g><path className={sharp?"nx-sharpen-wood":undefined} d="M0 0 13-5 13 5Z" fill="#d6b58b"/><path className={sharp?"nx-sharpen-lead":undefined} d="M0 0 4-1.6 4 1.6Z" fill="#252820"/><path d="M13-5H62V5H13Z" fill="#c49a42"/><path d="M13-1.5H62V1.5H13Z" fill="#f3d680"/><path d="M62-5H69V5H62Z" fill="#abb0a5"/><path d="M69-5H75Q79 0 75 5H69Z" fill={sharp?'#b96c57':'#29382d'}/></g>;
}
function WritingArtwork({pen=false,id}) {
  return <>
    <defs><clipPath id={id}><rect className="nx-ink-reveal" x="20" y="39" width="160" height="28"/></clipPath></defs>
    <path d="M20 70H200" stroke="#c6ab6f" strokeWidth=".5" opacity=".35"/>
    <text x="20" y="61" textLength="160" lengthAdjust="spacingAndGlyphs" clipPath={`url(#${id})`} fill="#a27a32" fontFamily={pen?'Georgia, serif':'Arial, sans-serif'} fontSize={pen?'21':'10.5'} letterSpacing={pen?'2':'1'}>{pen?'PRINCE NX':'WRITE • CREATE • ACHIEVE'}</text>
    {/* The clip edge and tip share an identical linear 160-unit travel. */}
    <g className="nx-writer-travel"><g className="nx-writing-touch">
      {pen?<g transform="rotate(-56)"><path d="M0 0 11-5 21-4 21 4 11 5Z" fill="#d7b761" stroke="#9f792e" strokeWidth=".6"/><path d="M0 0H15" stroke="#57452a" strokeWidth=".6"/><circle cx="14" cy="0" r="1.4" fill="#57452a"/><rect x="21" y="-4.5" width="40" height="9" rx="4" fill="#1e2822"/><path d="M23-4.5V4.5M55-4V4" stroke="#d7b761" strokeWidth="2"/></g>:<g transform="rotate(-54) scale(.72)"><Pencil/></g>}
    </g></g>
  </>;
}
export function MovingPencil(){const id=useId();return <AnimationFrame label="moving pencil" kind="pencil"><WritingArtwork id={id}/></AnimationFrame>}
export function WritingPen(){const id=useId();return <AnimationFrame label="writing pen" kind="pen"><WritingArtwork pen id={id}/></AnimationFrame>}
export function OpeningBook(){return <AnimationFrame label="opening book" kind="book">
  <g transform="translate(110 66)">
    <path d="M-53 6H53" stroke="#c4ac75" strokeWidth=".7" opacity=".4"/>
    <g className="nx-book-body">
      <path d="M-48-40Q-24-47 0-38Q24-47 48-40V3Q24-3 0 5Q-24-3-48 3Z" fill="#25392d" stroke="#b99a54" strokeWidth="1.5"/>
      <path d="M-43-37Q-22-42-2-35V0Q-22-6-43-1ZM43-37Q22-42 2-35V0Q22-6 43-1Z" fill="#f5efdc"/>
      {[-29,-22,-15].map(y=><path key={y} d={`M-37 ${y}Q-22 ${y-4}-8 ${y}M8 ${y}Q22 ${y-4}37 ${y}`} fill="none" stroke="#c1b597" strokeWidth=".8"/>)}
      {[0,1,2].map(n=><g className={`nx-book-page nx-book-page-${n}`} key={n}><path d="M1-35Q23-43 43-37V-1Q22-7 1 0Z" fill="#fff9e8" stroke="#c8b88e" strokeWidth=".6"/><path d="M8-28Q23-33 36-29M8-20Q23-25 36-21" fill="none" stroke="#d4c5a1" strokeWidth=".8"/></g>)}
    </g>
    <g className="nx-book-cover"><rect x="-2" y="-43" width="50" height="48" rx="2" fill="#25392d" stroke="#bb9a50" strokeWidth="1.3"/><path d="M4-40V2M11-33H39M11-29H32" stroke="#bd9b50" strokeWidth=".8"/><text x="25" y="-13" textAnchor="middle" fontFamily="Georgia,serif" fontSize="9" fill="#e1c781">NX</text><path d="M34-5V10L38 7 42 10V-5" fill="#b6934e"/></g>
  </g>
</AnimationFrame>}
export function PencilSharpener(){return <AnimationFrame label="pencil sharpener" kind="sharpener">
  <g className="nx-sharpen-pencil"><g transform="translate(124 36) rotate(180)"><g className="nx-pencil-roll"><Pencil sharp/></g></g></g>
  <g transform="translate(140 25)"><path d="M-4 9 7 0H39L45 9V36H-4Z" fill="#a4b5a5" stroke="#4b6250" strokeWidth="1.2"/><path d="M-4 9H45M7 0V30" fill="none" stroke="#536c58" strokeWidth="1"/><ellipse cx="-3" cy="12" rx="4" ry="7" fill="#26372b"/><path d="M13 8H36V27H13Z" fill="#d9dcd0" stroke="#778273"/><path d="M15 10 34 25" stroke="#8f998a"/><circle cx="24" cy="17" r="2" fill="#6b7467"/></g>
  {[0,1,2,3].map(n=><g className={`nx-shaving nx-shaving-${n}`} key={n}><path d="M0 0q7-5 10 1t9 0q-4 7-9 3T0 0" fill="#d9b580" stroke="#b59157" strokeWidth=".6"/></g>)}
  <path d="M45 78H190" stroke="#c6ab6f" strokeWidth=".6" opacity=".35"/>
</AnimationFrame>}

export default function StationeryAnimationStrip(){
  const {pathname,search}=useLocation();
  const category=new URLSearchParams(search).get('category');
  const kind=pathname==='/'?'pencil':pathname==='/shop'?({'Books':'book','Notebooks':'book','School Stationery':'sharpener','Pens':'pen','Writing Instruments':'pen'}[category]):null;
  const Illustration={pencil:MovingPencil,book:OpeningBook,sharpener:PencilSharpener,pen:WritingPen}[kind];
  return Illustration?<div className="nx-animation-strip"><Illustration key={`${pathname}:${category||''}`}/></div>:null;
}



