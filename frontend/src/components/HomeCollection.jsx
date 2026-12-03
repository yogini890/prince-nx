import Card from './ProductCard';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './HomeCollection.css';

const demoProducts = [
  ['Sage Everyday Journal', 'journals', 79, 99, 'Notebooks'],
  ['Midnight Dotted Notebook', 'notebooks', 149, 199, 'Notebooks'],
  ['Pastel Highlighter Set', 'highlighters', 79, 99, 'School Stationery'],
  ['Study Sticky Notes', 'sticky-notes', 399, 499, 'School Stationery'],
].map(([name, image, price, mrp, category]) => ({
  _id: image, name, images: [`/images/products/${image}.webp`], price, mrp, category, brand: 'Demo catalogue',
}));

export default function HomeCollection({ title, subtitle, query, data, failure, reload }) {
  const preview = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === 'true' && failure?.unavailable;
  const loading = !data && !failure;
  const products = preview ? demoProducts : data?.products.slice(0, 4) ?? [];

  return (
    <section className={`section collection-section ${query ? 'collection-mint' : 'collection-lavender'}`}>
      <div className="section-heading">
        <div><p className="eyebrow">{subtitle}</p><h2>{title}</h2></div>
        <Link className="text-link" to={query ? `/shop?${query}` : '/shop'}>
          View collection <ArrowRight size={17}/>
        </Link>
      </div>
      {failure && (
        <div className="empty collection-feedback">
          <p role="status">{preview ? 'Demo preview. The live catalogue is unavailable.' : 'We couldn’t load this collection.'}</p>
          {import.meta.env.DEV && <p>{failure.message}{failure.status ? ` (HTTP ${failure.status})` : ''}</p>}
          <button type="button" className="secondary" onClick={reload}>Try again</button>
        </div>
      )}
      {data && !products.length && <p className="empty">This collection has no products yet.</p>}
      {loading && <p className="collection-loading" role="status">Loading products…</p>}
      <div className="grid products" aria-busy={loading}>
        {loading
          ? Array.from({ length: 4 }, (_, index) => (
            <div className="collection-skeleton product" key={index} aria-hidden="true">
              <div/><span/><span/>
            </div>
          ))
          : products.map((product) => <Card key={product._id} p={product} preview={preview} showDiscount/>)}
      </div>
    </section>
  );
}

