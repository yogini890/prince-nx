import { Link } from 'react-router-dom';
import './SaleMarquee.css';

const defaultMessages = [
  { text: 'Limited time only' },
  { text: 'Mega stationery sale' },
  { text: 'Up to {discount}% off', highlight: true },
  { text: 'Special offer' },
  { text: 'Shop now', action: true },
  { text: 'Grab your favourites' },
];

export default function SaleMarquee({
  messages = defaultMessages,
  discount = 80,
  shopTo = '/shop',
  duration = '28s',
  background = 'var(--sale-black)',
  foreground = 'var(--white)',
  accent = 'var(--sale-lime)',
}) {
  return (
    <section
      aria-label="Stationery sale"
      className="sale-marquee"
      style={{
        '--sale-duration': duration,
        '--sale-background': background,
        '--sale-foreground': foreground,
        '--sale-accent': accent,
      }}
    >
      <div className="sale-marquee__track">
        {[false, true].map((duplicate) => (
          <div className="sale-marquee__group" key={String(duplicate)} aria-hidden={duplicate || undefined}>
            {messages.map(({ text, highlight, action }) => {
              const label = text.replaceAll('{discount}', String(discount));

              return (
                <div className="sale-marquee__item" key={text}>
                  {action ? (
                    <Link className="sale-marquee__action" to={shopTo} tabIndex={duplicate ? -1 : undefined}>
                      <span>{label}</span><span aria-hidden="true">↗</span>
                    </Link>
                  ) : (
                    <span className={highlight ? 'sale-marquee__highlight' : undefined}>{label}</span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
