import { withBasePath } from "./lib/paths";
import { HeroLightLive } from "./components/hero-light-live";

export function Hero() {
  return (
    <section className="hero hero-live-page" aria-labelledby="hero-title">
      <div className="light-stage">
        <div className="light-copy">
          <p className="light-index">01　/　Квартиры и свет</p>
          <h1 id="hero-title">Свет меняет<br />квартиру.</h1>
          <p className="light-lead">Помогу выбрать новостройку в Уфе.</p>
          <p className="light-sub">Сравним ЖК, планировки и условия.</p>
          <a className="button light-cta" href="#apartments">Смотреть квартиры</a>
        </div>
        <HeroLightLive
          posterUrl={withBasePath("/images/hero-light/live-poster-0800.webp")}
          outlineUrl={withBasePath("/images/hero-light/live-outline.svg")}
          modelUrl={withBasePath("/images/hero-light/live-model.json")}
          furnitureUrl={withBasePath("/images/hero-light/live-furniture.bin")}
          noticeUrl={withBasePath("/images/hero-light/THIRD_PARTY_NOTICES.txt")}
        />
        <p className="light-area">
          <strong>55 м²</strong>
          <span>2 комнаты · Демо-план<small>Не предложение о продаже</small></span>
        </p>
        <p className="light-note">Свет на демо-планировке 55 м². Ориентация и меблировка условные. Не расчёт инсоляции. <span className="hero-live-links"><a href={withBasePath("/kvartiry/primer-planirovki/#light")}>Свет на плане 2D</a></span></p>
      </div>
    </section>
  );
}
