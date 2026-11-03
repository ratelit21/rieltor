import { redirect } from "next/navigation";
import { articles } from "../../lib/articles";

export const dynamicParams = false;
export const generateStaticParams = () => articles.map(item => ({ slug: item.slug }));

export default function ArticlePage() {
  redirect("/kvartiry");
}
