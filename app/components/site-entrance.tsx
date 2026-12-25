import type { CSSProperties, ReactNode } from "react";
import { entranceInterior } from "../lib/entrance-images";
import { withBasePath } from "../lib/paths";

export function SiteEntrance({ children, enabled = false }: { children: ReactNode; enabled?: boolean }) {
  if (!enabled) return <div className="site-entrance">{children}</div>;

  return <div className="site-entrance" data-home-entrance style={{
    "--entrance-interior": `url("${entranceInterior}")`,
    "--entrance-realtor": `url("${withBasePath("/images/facade-evening.webp")}")`,
  } as CSSProperties}>
    <div className="entrance-layers" aria-hidden="true">
      <div className="entrance-base" />
      {["light", "realtor", "room"].map(name => <div key={name} className={`entrance-layer entrance-layer-${name}`}><div className="entrance-layer-image"><span className="entrance-layer-photo" /></div></div>)}
    </div>
    {children}
  </div>;
}
