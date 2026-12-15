import type { BookStoryboard } from "./types";
import { PSA_1 } from "./PSA-1";
import { PSA_2 } from "./PSA-2";

export const PSA: BookStoryboard = { chapters: { ...PSA_1, ...PSA_2 } };
