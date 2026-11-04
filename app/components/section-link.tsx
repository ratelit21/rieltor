"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { cancelSectionNavigation, startSectionNavigation } from "../lib/section-navigation";

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: "/kvartiry" | "/#about" | "/#questions";
};

export function SectionLink({ href, ...props }: Props) {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const router = useRouter();
  return <Link {...props} href={href} onNavigate={event => {
    if (matchMedia("(max-width: 700px)").matches) return;
    if (href === "/kvartiry" && pathname === "/kvartiry") {
      cancelSectionNavigation();
      return;
    }
    event.preventDefault();
    startSectionNavigation(href, () => router.push(href, { scroll: false }));
  }} />;
}
