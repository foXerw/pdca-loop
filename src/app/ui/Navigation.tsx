'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Target, NotebookPen } from 'lucide-react';

const links = [
  { href: '/', label: '今日', icon: LayoutDashboard },
  { href: '/plans', label: '计划', icon: Target },
  { href: '/reviews', label: '回顾', icon: NotebookPen },
];

export function Navigation() {
  const path = usePathname();
  return (
    <nav className="navigation" aria-label="主导航">
      {links.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={path === href || path.startsWith(href + '/') ? 'page' : undefined}>
          <Icon size={17} />{label}
        </Link>
      ))}
    </nav>
  );
}
