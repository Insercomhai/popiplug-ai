'use client';

import Link from 'next/link';
import { productGroups, productHref } from '../lib/products';

function Badge({ children }) {
  if (!children) return null;
  return <span className="productBadge">{children}</span>;
}

function ProductIcon({ tone }) {
  return <span className={`productIcon ${tone || 'default'}`}>P</span>;
}

export default function ProductsMegaMenu() {
  const featured = productGroups.find((group) => group.title === 'Featured');
  const columns = productGroups.filter((group) => group.title !== 'Featured');

  return (
    <div className="productsMenu">
      <button className="navLink productsTrigger" type="button">Products <span>v</span></button>
      <div className="megaPanel" aria-label="Products submenu">
        <div className="featuredProducts">
          {featured.items.map((item) => (
            <Link className={`featuredProduct ${item.tone}`} key={item.slug} href={productHref(item.slug)}>
              <ProductIcon tone={item.tone} />
              <span><strong>{item.name} <Badge>{item.badge}</Badge></strong><small>{item.description}</small></span>
            </Link>
          ))}
        </div>
        <div className="productColumns">
          {columns.map((group) => (
            <section className="productColumn" key={group.title}>
              <h3>{group.title}</h3>
              <div className="productList">
                {group.items.map((raw) => {
                  const item = Array.isArray(raw) ? { name: raw[0], slug: raw[1], description: raw[2], badge: raw[3] } : raw;
                  return (
                    <Link className="productLink" key={item.slug} href={productHref(item.slug)}>
                      <ProductIcon />
                      <span><strong>{item.name} <Badge>{item.badge}</Badge></strong><small>{item.description}</small></span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
