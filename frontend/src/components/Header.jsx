import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {Search,Heart,ShoppingBag,UserRound,ArrowRight,Menu,X} from 'lucide-react';
import {useShop} from '../context/Shop';import {categories} from '../services/navigation';import {api} from '../services/api';
import './Header.css';

export default function Header(){
 const {user,cart,wish}=useShop(),location=useLocation(),navigate=useNavigate();
 const query=new URLSearchParams(location.search),[search,setSearch]=useState(query.get('search')||''),[category,setCategory]=useState(query.get('category')||''),[mobileOpen,setMobileOpen]=useState(false),[detailCategory,setDetailCategory]=useState(null);
 const dropdown=useRef(null),menuButton=useRef(null),navRef=useRef(null);
 useEffect(()=>{setMobileOpen(false);if(dropdown.current)dropdown.current.open=false;setSearch(new URLSearchParams(location.search).get('search')||'');setCategory(new URLSearchParams(location.search).get('category')||'');},[location.pathname,location.search]);
 useEffect(()=>{let active=true;const match=location.pathname.match(/^\/product\/([^/]+)$/);if(match)api('/products/'+match[1]).then(p=>{if(active)setDetailCategory({path:location.pathname,category:p.category})}).catch(()=>{});return()=>{active=false}},[location.pathname]);
 useEffect(()=>{function outside(e){if(dropdown.current&&!dropdown.current.contains(e.target))dropdown.current.open=false;if(navRef.current&&!navRef.current.contains(e.target)&&!menuButton.current?.contains(e.target))setMobileOpen(false)}document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)},[]);
 const currentCategory=query.get('category')||(detailCategory?.path===location.pathname?detailCategory.category:null);
 const listing=location.pathname==='/shop',offers=listing&&query.has('maxPrice')&&!currentCategory;
 const allActive=listing&&!currentCategory&&!offers;
 const count=cart.items.reduce((sum,item)=>sum+item.quantity,0);
 function submit(e){e.preventDefault();const params=new URLSearchParams();if(search.trim())params.set('search',search.trim());if(category)params.set('category',category);navigate('/shop'+(params.size?'?'+params.toString():''))}
 function escape(e){if(e.key==='Escape'){if(dropdown.current)dropdown.current.open=false;setMobileOpen(false);menuButton.current?.focus()}}
 function categoryLink(c){return <Link key={c} to={'/shop?category='+encodeURIComponent(c)} className={currentCategory===c?'is-active':undefined} aria-current={currentCategory===c?'page':undefined}>{c}</Link>}
 return <div className="customer-header" onKeyDown={escape}>
  <header className="customer-header-main">
   <Link to="/" className="brand" aria-label="Prince NX home"><img src="/logo.png" alt="" width="65" height="65"/><span>PRINCE NX<small>BOOKS & STATIONERY</small></span></Link>
   <form className="search" role="search" onSubmit={submit}>
    <select name="category" aria-label="Search category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All Categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
    <input name="search" aria-label="Search the collection" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find your next favourite thing…"/>
    <button className="customer-search-submit" type="submit" aria-label="Search"><Search size={21}/></button>
   </form>
   <div className="header-actions">
    <Link aria-label={user?'Account':'Sign in'} to={user?'/account':'/login'} aria-current={['/account','/login','/register'].includes(location.pathname)?'page':undefined}><UserRound/><span>{user?'Account':'Sign in'}</span></Link>
    <Link aria-label={`Wishlist, ${wish.products.length} items`} to="/wishlist" aria-current={location.pathname==='/wishlist'?'page':undefined}><Heart/><b>{wish.products.length}</b></Link>
    <Link aria-label={`Shopping bag, ${count} items`} to="/cart" aria-current={location.pathname==='/cart'?'page':undefined}><ShoppingBag/><b key={count} className="cart-count" aria-live="polite">{count}</b></Link>
   </div>
  </header>
  <div className="customer-mobile-bar"><button ref={menuButton} type="button" aria-expanded={mobileOpen} aria-controls="customer-navigation" onClick={()=>setMobileOpen(v=>!v)}>{mobileOpen?<X size={18}/>:<Menu size={18}/>}<span>Shop by category</span></button><Link to="/shop?maxPrice=299">Offers ↗</Link></div>
  <nav ref={navRef} id="customer-navigation" className={'customer-navigation'+(mobileOpen?' mobile-open':'')} aria-label="Main navigation">
   <details ref={dropdown} className={'nav-menu'+(allActive?' is-active':'')} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();e.currentTarget.open=false;e.currentTarget.querySelector('summary').focus()}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}>
    <summary>Shop all <span aria-hidden="true">⌄</span></summary><div className="nav-dropdown"><Link to="/shop" className={allActive?'is-active':undefined} aria-current={allActive?'page':undefined}>All stationery <ArrowRight size={15}/></Link>{categories.map(categoryLink)}</div>
   </details>
   {categories.map(categoryLink)}<Link className={'gold'+(offers?' is-active':'')} aria-current={offers?'page':undefined} to="/shop?maxPrice=299">Offers ↗</Link>
  </nav>
 </div>;
}
