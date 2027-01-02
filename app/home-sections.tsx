import Image from "next/image";
import { SectionLink } from "./components/section-link";
import { ChevronDown, MessageCircle } from "lucide-react";
import { ContactButton } from "./components/contact-link";
import { PropertyCard } from "./components/property-card";
import { FilterForm } from "./kvartiry/catalogue-filters";
import { districts, properties } from "./lib/properties";
import { withBasePath } from "./lib/paths";

export function HomeCatalogue() {
  return (
    <section className="home-section home-catalogue" id="apartments" aria-labelledby="apartments-title">
      <div className="section-heading">
        <div><h2 id="apartments-title">Планировки</h2><p>{properties.length === 3 ? "3 демо-варианта" : `Демо-варианты: ${properties.length}`} · цены условные</p></div>
        <SectionLink href="/kvartiry" className="underlined-link">Весь каталог</SectionLink>
      </div>
      <FilterForm districts={districts} />
      <div className="catalogue-list home-list">{properties.map((item, index) => <PropertyCard key={item.id} property={item} eager={index === 0} />)}</div>
    </section>
  );
}

export function AboutRealtor() {
  return (
    <section className="home-section about-section" id="about" aria-labelledby="about-title">
      <h2 id="about-title">Обо мне</h2>
      <div className="about-panel">
        <div className="about-copy">
          <p className="about-statement">Выбирать дом хочется спокойно.<br />Я за такой подход.</p>
          <p className="about-lead">За каждой планировкой — ваша повседневная жизнь. Где пить кофе утром, работать в тишине, собираться всей семьёй.</p>
          <p>Поэтому начнём с вас: что важно, к чему привыкли и что хочется изменить. А потом разберём квартиры — без спешки и непонятных терминов.</p>
          <div className="about-signature"><span className="brand-name">Имя Риелтора</span><span>Ваш риелтор по новостройкам Уфы</span></div>
        </div>
        <figure className="about-photo"><Image src={withBasePath("/images/living-space.webp")} alt="Солнечный интерьер с мягким светом у окна" width={1600} height={2400} sizes="(max-width: 700px) 100vw, 45vw" /><figcaption>Пример пространства · не объект продажи</figcaption></figure>
      </div>
      <div className="about-principles" aria-label="Как я подхожу к выбору">
        <article><span aria-hidden="true">01</span><div><h3>Сначала — услышать</h3><p>Обсудим ваш ритм жизни, бюджет и то, без чего будущий дом не представить.</p></div></article>
        <article><span aria-hidden="true">02</span><div><h3>Потом — разобраться</h3><p>Сравним варианты на понятных примерах: комнаты, хранение, свет и расположение.</p></div></article>
        <article><span aria-hidden="true">03</span><div><h3>Решение — за вами</h3><p>Объясню различия и помогу собрать вопросы, которые стоит уточнить до покупки.</p></div></article>
      </div>
    </section>
  );
}

const questions = [
  { title: "Можно обратиться, если я ещё не знаю, какую квартиру хочу?", answer: "Да. Для первого разговора достаточно рассказать, что для вас важно: район, примерный бюджет или планы на переезд. Готовый список требований не нужен — разберёмся вместе." },
  { title: "Обязательно заполнять анкету, чтобы связаться?", answer: "Нет. В шапке всегда есть «Связаться». Там можно оставить телефон или Telegram; вопрос добавляется по желанию. Достаточно одного контакта — остальное обсудим в разговоре." },
  { title: "Как задать вопрос о конкретной квартире?", answer: "Нажмите «Спросить о квартире» в её карточке. Квартира уже будет указана в форме, поэтому не придётся заново объяснять, какой вариант вы смотрели." },
  { title: "Что показывает «Свет на плане»?", answer: "Это разбор света именно в выбранной квартире: её планировка, время суток и направление солнца. Сейчас на сайте демонстрационные модели с условной ориентацией — они помогают понять принцип и не заменяют расчёт инсоляции." },
  { title: "Что подготовить к первому разговору?", answer: "Примерный бюджет, удобные районы и несколько пожеланий к квартире. Если есть понравившиеся объявления — покажите их. Если пока нет ни одного варианта, это тоже хорошая точка для начала." },
];

export function HomeQuestions() {
  return (
    <section className="home-section faq-section" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Вопросы и ответы</h2>
      <div className="faq-heading">
        <p className="faq-lead">Можно просто спросить.</p>
        <p>Не нужно заранее разбираться в недвижимости, чтобы начать выбирать свой дом.</p>
      </div>
      <div className="faq-list">{questions.map((item, index) => <details className="faq-item" key={item.title} open={index === 0 || undefined}><summary><h3>{item.title}</h3><ChevronDown aria-hidden="true" /></summary><p>{item.answer}</p></details>)}</div>
    </section>
  );
}

export function HomeContact() {
  return <section className="home-section home-contact" aria-labelledby="home-contact-title"><div className="home-contact-panel"><div><h2 id="home-contact-title">Остались вопросы?</h2><p>Оставьте контакт — я свяжусь с вами.</p></div><ContactButton className="button">Связаться <MessageCircle aria-hidden="true" /></ContactButton></div></section>;
}
