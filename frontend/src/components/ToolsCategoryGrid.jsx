import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import './ToolsCategoryGrid.css';

const categories = [
  ['All Stationery', 'all-stationery', '', 'Spiral notebook with two blue pens'],
  ['Pens', 'tools-pens', 'Pen', 'Three premium pens in teal, navy and pink'],
  ['Notebooks', 'tools-notebooks', 'Notebook', 'Black spiral notebook stacked on a cream hardcover'],
  ['Planners', 'planners', 'Planner', 'Daily planner with a colourful floral border'],
  ['Pencils', 'pencils', 'Pencil', 'Row of yellow wooden pencils'],
  ['Erasers', 'erasers', 'Eraser', 'White stationery erasers in blue and green sleeves'],
  ['Sharpeners', 'sharpeners', 'Sharpener', 'Lime desktop crank sharpener and blue handheld sharpener'],
  ['Sticky Notes', 'sticky-notes', 'Sticky Notes', 'Stacked lime, pink and yellow sticky note pads'],
  ['Memo Pads', 'memo-pads', 'Memo', 'White memo pad with a black header'],
  ['Calendars', 'calendars', 'Calendar', 'Spiral desktop flip calendar with yellow and coral date cards'],
  ['Highlighters', 'highlighters', 'Highlighter', 'Three bright highlighter pens'],
  ['Rulers', 'rulers', 'Ruler', 'Pink, blue and clear rulers'],
  ['To-do Lists', 'to-do-lists', 'Task', 'Cream task checklist on a sage backing'],
  ['Journals', 'journals', 'Journal', 'Tan leather wrap journal with a strap'],
  ['Bookmarks', 'bookmarks', 'Bookmark', 'Assorted colourful patterned bookmarks'],
  ['Notepads', 'notepads', 'Pad', 'Slim white pocket notepad'],
  ['Geometry Sets', 'geometry-sets', 'Geometry', 'Open blue geometry tin with a compass and measuring tools'],
];

export default function ToolsCategoryGrid() {
  const [catalogLinks, setCatalogLinks] = useState({});
  const [entered, setEntered] = useState(false);
  const headingId = useId();
  const gridRef = useRef(null);

  useEffect(() => {
    let active = true;
    api('/catalog/collections')
      .then((collections) => {
        if (active) {
          setCatalogLinks(Object.fromEntries(collections.map(({ label, href }) => [label, href])));
        }
      })
      .catch(() => {
        // The existing shop search remains available as a fallback.
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, { threshold: 0.08 });
    observer.observe(gridRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="tools-for-ideas" className="tools-section" aria-labelledby={headingId}>
      <h2 id={headingId}>Tools That Bring Ideas to Life</h2>
      <div ref={gridRef} className="tools-grid" data-entered={entered}>
        {categories.map(([label, slug, search, alt], index) => (
          <Link
            className={`tools-cell tools-tone-${index % 3}`}
            to={catalogLinks[label] ?? (search ? `/shop?${new URLSearchParams({ search })}` : '/shop')}
            key={slug}
            style={{ '--tools-order': index }}
          >
            <span className="tools-image">
              <img src={`/images/categories/${slug}.webp`} alt={alt} width="240" height="240" loading="lazy" decoding="async" />
            </span>
            <span className="tools-label">{label}<span className="tools-arrow" aria-hidden="true">›</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
