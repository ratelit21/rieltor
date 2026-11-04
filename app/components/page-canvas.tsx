import type { CSSProperties, ReactNode } from "react";
import { withBasePath } from "../lib/paths";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { SiteEntrance } from "./site-entrance";
import { SiteScenery } from "./site-scenery";

export function PageCanvas({ children, footer = "standard", entrance = false }: { children: ReactNode; footer?: "standard" | "minimal"; entrance?: boolean }) {
  return (
    <SiteEntrance enabled={entrance}><div className="page-canvas" style={{ "--canopy-image": `url("${withBasePath("/images/hero-leaf-canopy.webp")}")`, "--foliage-image": `url("${withBasePath("/images/foliage-left.png")}")` } as CSSProperties}>
      <SiteScenery />
      <div className="section-navigation-cover" aria-hidden="true"><SiteScenery /></div>
      <div className="viewport-top-background" aria-hidden="true"><span><SiteScenery /></span><span><SiteScenery /></span></div>
      <a className="skip-link" href="#main">Перейти к содержимому</a>
      <SiteHeader />
      {children}
      <SiteFooter variant={footer} />
    </div></SiteEntrance>
  );
}
