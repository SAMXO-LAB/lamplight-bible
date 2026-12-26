import ChapterPage, { generateMetadata } from "./ChapterPage";

export { generateMetadata };
export default ChapterPage;

export const revalidate = 86400;
export const dynamicParams = true;
export function generateStaticParams() {
  return []; // rendered on first request, then cached
}
