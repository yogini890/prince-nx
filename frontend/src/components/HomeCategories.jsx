import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categories } from '../services/navigation';
import './HomeCategories.css';

const categoryPhotos = {
  Books: ['books', 'Hardcover and paperback books arranged around an open book'],
  'School Stationery': ['school-stationery', 'Canvas pencil case with pencils, erasers, a ruler, a sharpener and scissors'],
  'Office Supplies': ['office-supplies', 'Wooden desk organiser with a stapler, paper clips and memo paper'],
  'Art & Craft': ['art-craft', 'Watercolour palette, paintbrushes and coloured pencils beside painted swatches'],
  Notebooks: ['notebooks', 'Spiral notebook, hardcover notebook and journal arranged together'],
  Pens: ['pens', 'Fountain pens and colourful gel pens arranged in a row'],
};

export default function HomeCategories() {
  return (
    <section id="categories" className="section category-section" aria-labelledby="home-categories-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">A PLACE FOR EVERY IDEA</p>
          <h2 id="home-categories-heading">What will you create today?</h2>
        </div>
        <Link to="/shop" className="text-link">Explore all <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <div className="home-category-grid">
        {categories.map((category, index) => {
          const [filename, alt] = categoryPhotos[category];

          return (
            <Link
              className="home-category-card"
              key={category}
              to={'/shop?category=' + encodeURIComponent(category)}
              style={{ '--category-index': index }}
            >
              <div className="home-category-photo">
                <img
                  src={import.meta.env.BASE_URL + 'images/categories/' + filename + '.webp'}
                  alt={alt}
                  width={840}
                  height={840}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <h3>{category}<ArrowUpRight size={16} aria-hidden="true" /></h3>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
