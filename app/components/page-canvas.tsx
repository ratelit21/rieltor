import type { CSSProperties, ReactNode } from "react";
import { withBasePath } from "../lib/paths";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { SiteEntrance } from "./site-entrance";

export function PageCanvas({ children, footer = "standard", entrance = false }: { children: ReactNode; footer?: "standard" | "minimal"; entrance?: boolean }) {
  return (
    <SiteEntrance enabled={entrance}><div className="page-canvas" style={{ "--canopy-image": `url("${withBasePath("/images/hero-leaf-canopy.webp")}")`, "--foliage-image": `url("${withBasePath("/images/foliage-left.png")}")` } as CSSProperties}>
      <div className="page-scenery" aria-hidden="true"><span className="page-leaves page-leaves-top" /><span className="page-leaves page-leaves-side" /><span className="page-leaves page-leaves-bottom" /></div>
      <a className="skip-link" href="#main">Перейти к содержимому</a>
      <SiteHeader />
      {children}
      <SiteFooter variant={footer} />
    </div></SiteEntrance>
  );
}
