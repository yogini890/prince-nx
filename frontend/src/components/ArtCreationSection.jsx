import React,{useEffect,useId,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,Play,Pause} from 'lucide-react';
import './ArtCreationSection.css';

function ColourSketch(){const id=useId();return <svg viewBox="0 0 600 360" aria-hidden="true" focusable="false">
 <defs><pattern id={id+'paper'} width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="5" r=".7" fill="#d8ccb5" opacity=".32"/><circle cx="13" cy="14" r=".5" fill="#d8ccb5" opacity=".3"/></pattern></defs>
 <rect width="600" height="360" rx="20" fill="#e1eede"/>
 <g transform="translate(70 22) rotate(-3 200 150)"><rect x="7" y="9" width="388" height="308" rx="5" fill="#547557" opacity=".13"/><rect width="388" height="308" rx="5" fill="#fffcf3"/><rect width="388" height="308" rx="5" fill={`url(#${id}paper)`}/>
  <path d="M185 270Q198 200 188 118M192 235Q148 218 130 176M194 211Q231 194 248 151M192 184Q159 161 154 139" fill="none" stroke="#607253" strokeWidth="2" strokeLinecap="round"/>
  <g stroke="#798071" strokeWidth="1.1" strokeLinejoin="round">
   <path d="M192 236Q129 250 119 198Q168 190 192 236Z" fill="#fffaf0"/><path d="M194 211Q245 221 265 177Q218 161 194 211Z" fill="#fffaf0"/><path d="M189 184Q151 186 142 149Q177 145 189 184Z" fill="#fffaf0"/>
   <path d="M192 236Q129 250 119 198Q168 190 192 236Z" className="art-paint art-leaf-one" fill="#78ad87"/><path d="M194 211Q245 221 265 177Q218 161 194 211Z" className="art-paint art-leaf-two" fill="#a1c98e"/><path d="M189 184Q151 186 142 149Q177 145 189 184Z" className="art-paint art-leaf-three" fill="#70a899"/>
  </g>
  <g transform="translate(188 105)" stroke="#827b75" strokeWidth="1.1">
   {[0,60,120,180,240,300].map((angle,i)=><g key={angle} transform={`rotate(${angle})`}><path d="M0 0C-35-18-30-65-7-55C17-55 23-18 0 0Z" fill="#fffaf0"/><path d="M0 0C-35-18-30-65-7-55C17-55 23-18 0 0Z" className={'art-paint art-petal art-petal-'+i} fill={['#b493d4','#e29fbc','#efb480','#e7a0ba','#a4b5df','#cb9cd0'][i]}/></g>)}
   <circle r="15" fill="#fffaf0"/><circle className="art-paint art-flower-centre" r="15" fill="#f0cd68"/><g fill="#a17f45" stroke="none"><circle cx="-5" cy="-4" r="1.5"/><circle cx="5" cy="2" r="1.5"/><circle cx="-2" cy="7" r="1.5"/><circle cx="5" cy="-7" r="1.5"/></g>
  </g>
  <path d="M107 275Q132 268 148 273M226 277Q247 268 275 274" stroke="#c6c4b2" strokeWidth="1" fill="none"/>
  <text x="24" y="286" fontFamily="Georgia,serif" fontSize="10" fill="#8b8275">a little colour. a new possibility.</text>
 </g>
 <g transform="translate(489 76) rotate(12)"><rect x="-7" y="-4" width="66" height="203" rx="13" fill="#fffaf0" stroke="#c7c8b7"/><g stroke="#fffaf0" strokeWidth="4">{['#dc9db7','#eab780','#e6cc65','#83b58a','#80b6bf','#af98d0'].map((colour,i)=><rect key={colour} x="5" y={9+i*30} width="37" height="24" rx="6" fill={colour}/>)}</g></g>
 <g className="art-brush"><g transform="rotate(28)"><path d="M0 0Q-10-18 0-33Q10-18 0 0Z" fill="#a57864"/><path d="M0 0Q-5-7-4-12Q0-9 4-12Q5-7 0 0Z" fill="#a17fbd"/><path d="M-4-32H4V-52H-4Z" fill="#b6b8a8"/><path d="M-4-52V-119Q0-127 4-119V-52Z" fill="#c59d66"/><path d="M-1-54V-119" stroke="#e4c596" strokeWidth="1.5"/></g></g>
 <circle cx="500" cy="316" r="14" fill="#d3b7e6" opacity=".65"/><circle cx="535" cy="305" r="6" fill="#ecc57b"/>
</svg>}

export default function ArtCreationSection(){
 const ref=useRef(null),[visible,setVisible]=useState(false),[tabVisible,setTabVisible]=useState(()=>!document.hidden);
 const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches),[choice,setChoice]=useState(null);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const preference=()=>{setReduced(media.matches);setChoice(null)};media.addEventListener('change',preference);
 const visibility=()=>setTabVisible(!document.hidden);document.addEventListener('visibilitychange',visibility);
 const observer='IntersectionObserver' in window?new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.15}):null;
 if(observer)observer.observe(ref.current);else setVisible(true);
 return()=>{observer?.disconnect();media.removeEventListener('change',preference);document.removeEventListener('visibilitychange',visibility)};
 },[]);
 const requested=choice??!reduced,playing=requested&&visible&&tabVisible,poster=reduced&&choice!==true;
 return <div className="creative-journey" id="creative-journey"><div className="creative-journey-heading"><p className="eyebrow">A LITTLE COLOUR. ENDLESS POSSIBILITIES.</p><h2>Your Creative Journey Starts Here</h2></div>
 <section ref={ref} className="art-feature" data-playing={playing} data-manual={choice===true} data-poster={poster} aria-labelledby="art-feature-title">
  <figure className="art-feature-media"><ColourSketch/><figcaption>Original SVG animation · Video fallback</figcaption><button type="button" className="art-playback" onClick={()=>setChoice(!requested)} aria-label={requested?'Pause colour animation':'Play colour animation'} aria-pressed={requested}>{requested?<Pause size={15}/>:<Play size={15}/>}<span>{requested?'Pause':'Play'}</span></button></figure>
  <div className="art-feature-copy"><p className="eyebrow">MAKE SOMETHING THAT’S YOURS</p><h2 id="art-feature-title">Bring Your<br/>Imagination to Life</h2><p>Explore colours, brushes, sketchbooks and everything you need to create your next masterpiece.</p><Link className="button" to="/shop?category=Art%20%26%20Craft">Shop Art & Craft <ArrowRight size={17}/></Link><small>A sketch, a splash of colour, a world of possibility.</small></div>
 </section></div>;
}

