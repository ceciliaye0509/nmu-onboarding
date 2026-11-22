import Link from "next/link";

// "Projects › Seattle University › Task name" at the top of a page, so people
// can see where they are and go back one level (Nov 22, UI consistency pass).
// An item without href is the current page and is not a link.
export default function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((item, index) => (
          <li key={`${index}:${item.label}`}>
            {item.href
              ? <Link href={item.href}>{item.label}</Link>
              : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
