import { Hero } from "./hero";
import { AboutRealtor, HomeCatalogue, HomeQuestions, HomeContact } from "./home-sections";
import { PageCanvas } from "./components/page-canvas";

export default function HomePage() {
  return <PageCanvas entrance={false}><main id="main" className="home-page"><Hero /><HomeCatalogue /><AboutRealtor /><HomeQuestions /><HomeContact /></main></PageCanvas>;
}
