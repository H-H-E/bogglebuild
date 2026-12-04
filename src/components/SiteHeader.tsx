"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Blocks,
  BookOpen,
  LayoutTemplate,
  Play,
} from "lucide-react";

const links = [
  { href: "/play", label: "Practice", Icon: Play },
  { href: "/book", label: "The workbook", Icon: BookOpen },
  { href: "/worksheet", label: "Make a sheet", Icon: LayoutTemplate },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header no-print">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="Boggle Build home">
          <span className="brand-mark">
            <Blocks size={23} strokeWidth={1.7} />
          </span>
          <span>
            boggle<span className="brand-light">build</span>
            <span className="brand-dot">.</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="main-nav">
          {links.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={pathname === href ? "nav-link active" : "nav-link"}
            >
              <Icon size={16} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <Link href="/#progress" className="header-progress">
          My progress <ArrowUpRight size={16} />
        </Link>
      </div>
    </header>
  );
}
