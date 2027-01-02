import { ContactButton } from "./components/contact-link";
import { withBasePath } from "./lib/paths";
import { HeroLightLive } from "./components/hero-light-live";

export function Hero() {
  const planHref = withBasePath("/kvartiry/primer-planirovki/#light");
  return (
    <section className="hero hero-slice-page" aria-labelledby="hero-title" data-home-intro>
      <div className="light-copy">
        <div className="hero-copy-heading">
          <p className="light-index">Личный риелтор по новостройкам Уфы</p>
          <h1 id="hero-title">
            <span className="light-line"><span>Выберите квартиру,</span></span>{" "}
            <span className="light-line"><span>в которой будет</span></span>{" "}
            <span className="light-line"><span>хорошо жить</span></span>
          </h1>
        </div>
        <div className="hero-copy-right">
          <p className="light-lead">Подберу квартиру по вашему бюджету. Сравним районы и планировки.</p>
          <div className="light-actions">
            <ContactButton className="button light-cta">Получить консультацию</ContactButton>
            <a className="underlined-link light-catalogue" href="#apartments">Смотреть квартиры</a>
          </div>
        </div>
        <p className="light-demo">Демо · условная планировка 55 м² · не продаётся</p>
      </div>
      <div className="light-model">
        <HeroLightLive src={withBasePath("/full-demo/index.html?still")} planHref={planHref} />
      </div>
      <noscript><p className="light-note">Для 3D-демонстрации нужен JavaScript. Планировки доступны ниже.</p></noscript>
      <p className="light-note">
        <span>Ориентация и меблировка условные. Это иллюстрация, не расчёт инсоляции.</span>
        <a href={planHref}>Свет на плане 2D</a>
      </p>
    </section>
  );
}
