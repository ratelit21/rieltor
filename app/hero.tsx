import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { withBasePath } from "./lib/paths";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">Помогу выбрать квартиру в новостройке Уфы</h1>
        <p className="hero-lead">Сравним ЖК, планировки и условия покупки. Спокойно, понятно, вместе.</p>
        <Link className="button button-light hero-catalogue-link" href="#apartments">Смотреть квартиры <ArrowRight aria-hidden="true" /></Link>
      </div>
      <figure className="hero-portrait">
        <Image src={withBasePath("/images/hero-portrait.webp")} alt="Иллюстративный портрет риелтора" width={475} height={385} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 45vw, 475px" loading="eager" fetchPriority="high" />
        <figcaption>Портрет — иллюстрация</figcaption>
      </figure>
      <div className="hero-introduction">
        <span className="introduction-mark" aria-hidden="true" />
        <h2>Имя Риелтора</h2>
        <p>Разбираю варианты вместе с вами — от первого вопроса до выбора квартиры.</p>
      </div>
    </section>
  );
}
