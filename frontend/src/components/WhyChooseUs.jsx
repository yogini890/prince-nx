import React, { useId } from 'react';
import { Award, BadgeCheck, Globe, Truck } from 'lucide-react';
import './WhyChooseUs.css';

const features = [
  { Icon: BadgeCheck, title: '100% Genuine', description: 'Only authentic products, always.' },
  { Icon: Globe, title: 'Imported Brands', description: 'Discover premium stationery from around the world.' },
  { Icon: Truck, title: 'Fast Shipping', description: 'Quick dispatch and delivery across India.' },
  { Icon: Award, title: 'Premium Collection', description: 'Hand-curated creative essentials.' },
];

export default function WhyChooseUs() {
  const headingId = useId();

  return (
    <section className="why-choose" aria-labelledby={headingId} data-viewport-reveal>
      <h2 id={headingId}>Why Choose <span>Prince NX?</span></h2>
      <ul className="why-choose-grid" role="list">
        {features.map(({ Icon, title, description }, index) => (
          <li className="why-choose-card" key={title} style={{ '--feature-index': index }}>
            <span className="why-choose-icon" aria-hidden="true">
              <Icon size={29} strokeWidth={1.75} />
            </span>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
