import { BOOK_BY_ID } from "@/lib/bible/books";

const STEPS: [string, number, number, string, string][] = [
  ["LUK", 1, 1, "Luke 1", "Gabriel visits Mary"],
  ["LUK", 2, 0, "Luke 2", "Born in Bethlehem"],
  ["MAT", 2, 0, "Matthew 2", "The wise men follow the star"],
];

/** The Christmas story in three pictures: which chapter, and which frame of its picture story. */
export const CHRISTMAS_PICTURES = STEPS.map(([id, chapter, panel, ref, title]) => ({ slug: BOOK_BY_ID.get(id)!.slug, chapter, panel, ref, title }));
