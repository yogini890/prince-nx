import { useEffect, useRef, useState } from 'react';
import { Heart, Plus, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import Photo from './Photo';
import { useShop } from '../context/Shop';

const money = (value) => '₹' + Number(value || 0).toLocaleString('en-IN');

export default function ProductCard({ p, preview = false, showDiscount = false }) {
  const { wishlist, wish, change, cart, setNotice } = useShop();
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const saved = wish.products.some((product) => product._id === p._id);
  const to = '/product/' + p._id;
  const image = <Photo src={p.images[0]} alt={p.name} width="400" height="400"/>;
  const discount = Math.round((1 - p.price / p.mrp) * 100);

  async function add() {
    setBusy(true);
    try {
      const current = cart.items.find((item) => item.product?._id === p._id && item.variant === 'Standard');
      if (await change(p._id, (current?.quantity || 0) + 1)) {
        setAdded(true);
        setNotice(`${p.name} added to your bag`);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setAdded(false), 1800);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={'product' + (added ? ' product-added' : '')} data-category={p.category}>
      <div className="product-image">
        {preview ? image : <Link to={to}>{image}</Link>}
        {p.bestseller && !showDiscount
          ? <span className="badge">BESTSELLER</span>
          : discount > 0 && <span className="badge badge-discount">{discount}% OFF</span>}
        {!preview && <>
          <button
            className={'heart ' + (saved ? 'selected' : '')}
            aria-label={(saved ? 'Remove from wishlist: ' : 'Save to wishlist: ') + p.name}
            aria-pressed={saved}
            onClick={() => wishlist(p._id)}
          ><Heart size={18}/></button>
          <button disabled={busy || !p.stock} className={'quick-add' + (added ? ' is-added' : '')} onClick={add}>
            {busy ? 'Adding…' : added ? 'Added to bag' : p.stock ? 'Add to Cart' : 'Out of stock'}
            {added ? <Check size={16}/> : <Plus size={16}/>}
          </button>
        </>}
      </div>
      <div className="product-copy">
        <p className="eyebrow">{p.brand}</p>
        {preview ? <h3>{p.name}</h3> : <Link to={to}><h3>{p.name}</h3></Link>}
        <div className="price">{money(p.price)} <del>{money(p.mrp)}</del><span>Save {money(p.mrp - p.price)}</span></div>
      </div>
    </article>
  );
}
