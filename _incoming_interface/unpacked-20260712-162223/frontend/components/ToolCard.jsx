import Link from 'next/link';
import { productHref } from '../lib/products';

export default function ToolCard({ tool }) {
  return (
    <Link className="toolCard" href={productHref(tool.slug)}>
      <b>{tool.name}</b>
      <span>{tool.summary || tool.description}</span>
    </Link>
  );
}