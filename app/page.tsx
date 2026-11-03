import { Hero } from "./hero";
import { AboutRealtor, HomeCatalogue, HomeQuestions, HomeContact } from "./home-sections";
import { PageCanvas } from "./components/page-canvas";
import { withBasePath } from "./lib/paths";

export default function HomePage() {
  return <PageCanvas><link rel="preload" as="image" href={withBasePath("/images/living-space.webp")} /><link rel="preload" as="image" href={withBasePath("/images/entrance-realtor-back.webp")} /><main id="main" className="home-page"><Hero /><HomeCatalogue /><AboutRealtor /><HomeQuestions /><HomeContact /></main></PageCanvas>;
}
