import { Hero } from "./hero";
import { AboutRealtor, HomeCatalogue, HomeQuestions } from "./home-sections";
import { PageCanvas } from "./components/page-canvas";

export default function HomePage() {
  return <PageCanvas><main id="main" className="home-page"><Hero /><HomeCatalogue /><AboutRealtor /><HomeQuestions /></main></PageCanvas>;
}
