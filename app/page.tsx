import { Hero } from "./hero";
import { Journey } from "./journey";
import { HomeExperience, IntroductionLink } from "./home-experience";
import { HomeApproach, HomeCatalogue, HomeJournal, HomeQuestions } from "./home-sections";
import { PageCanvas } from "./components/page-canvas";
import { properties } from "./lib/properties";

export default function HomePage() {
  const options = properties.map(({ slug, title, rooms, complex, price, plan, planWidth, planHeight }) => ({ slug, title, rooms, complex, price, plan, planWidth, planHeight }));
  return <PageCanvas><main id="top"><HomeExperience><IntroductionLink /><Hero /><HomeCatalogue /><Journey options={options} /><HomeApproach /><HomeJournal /><HomeQuestions /></HomeExperience></main></PageCanvas>;
}
