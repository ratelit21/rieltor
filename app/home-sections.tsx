import Link from "next/link";
import { withBasePath } from "./lib/paths";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { PropertyCard } from "./components/property-card";
import { districts } from "./lib/properties";
import { articles } from "./lib/articles";

export function HomeCatalogue() {
  return <section className="home-section home-catalogue" id="apartments"><div className="section-heading"><Link href="/kvartiry" className="underlined-link">Все квартиры <ArrowUpRight /></Link><h2>Квартиры, которые стоит сравнить</h2></div><form className="home-filters" action={withBasePath("/kvartiry/")}><label><span>Комнаты</span><select name="rooms" aria-label="Комнаты"><option value="">Любые</option><option value="0">Студия</option><option value="1">1 комната</option><option value="2">2 комнаты</option><option value="3">3 комнаты</option></select></label><label><span>Бюджет</span><select name="budget" aria-label="Бюджет"><option value="">Любой</option><option value="8000000">До 8 млн ₽</option><option value="10000000">До 10 млн ₽</option><option value="15000000">До 15 млн ₽</option></select></label><label><span>Район</span><select name="district" aria-label="Район"><option value="">Любой</option>{districts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><button className="button button-light" type="submit">Показать</button></form><PropertyCard eager /></section>;
}

export function HomeApproach() {
  return <section className="home-section approach" id="approach"><div className="approach-intro"><h2>Помогаю увидеть<br />за метрами — ваш дом</h2><p>Выбирать квартиру проще, когда рядом есть человек, который понимает вашу задачу и помогает задавать правильные вопросы.</p><Link href="/podbor" className="underlined-link">Начнём с разговора <ArrowRight /></Link></div><div className="approach-points">{[{ title: "Сначала слушаю", text: "Разберёмся с вашим бюджетом, привычками и планами. Не нужно приходить с готовым решением." }, { title: "Помогаю сравнивать", text: "Посмотрим планировки и окружение дома. Отделим важное для вас от красивой презентации." }, { title: "Объясняю следующий шаг", text: "Зафиксируем вопросы по каждому варианту и обсудим, что ещё нужно уточнить для выбора." }].map((item, index) => <div key={item.title}><span>0{index + 1}</span><div><h3>{item.title}</h3><p>{item.text}</p></div></div>)}</div></section>;
}

export function HomeJournal() {
  return <section className="home-section"><div className="section-heading"><Link href="/zhurnal" className="underlined-link">Все записки <ArrowUpRight /></Link><h2>О выборе —<br />спокойно и по делу</h2></div><div className="article-cards">{articles.map(article => <Link key={article.slug} href={`/zhurnal/${article.slug}`} className="article-card"><h3>{article.title}</h3><p>{article.intro}</p><span className="article-read">Читать <ArrowRight /></span></Link>)}</div></section>;
}

export function HomeQuestions() {
  return <section className="home-section faq-section"><div><h2>Можно прийти<br />с вопросами</h2><p>И без готового списка квартир.</p></div><div className="faq-list">{[
    ["А если я ещё не знаю, какая квартира нужна?", "Это нормальная точка старта. Начнём с того, как вы живёте сейчас, что хотите изменить и какие условия для вас обязательны."],
    ["Можно обсудить конкретную планировку?", "Да. Из карточки квартиры можно перейти к запросу: выбранный вариант сохранится в его контексте. В каталоге доступны три демонстрационных примера с разными планировками."],
    ["Как понять, куда выходят окна?", "Расположение окон и окружение дома уточним по исходным материалам. Если сведений пока нет, это будет отмечено в карточке. Предположения не заменяют проверенные данные."],
    ["Можно ли сейчас отправить заявку?", "Пока нет. Можно составить и сохранить запрос на подбор. Приём заявок появится после добавления реальных контактов и подключения сервиса."],
  ].map(([question, answer]) => <details key={question}><summary>{question}<span className="faq-toggle" aria-hidden="true"><Plus /></span></summary><p>{answer}</p></details>)}</div></section>;
}

export function HomeInvitation() {
  return <section className="home-invitation"><p className="eyebrow">Ваша квартира начинается с вашей задачи</p><h2>Разберёмся вместе?</h2><p>Соберём ориентиры, с которыми легче выбирать.</p><Link href="/podbor" className="button">Составить запрос <ArrowRight /></Link></section>;
}
