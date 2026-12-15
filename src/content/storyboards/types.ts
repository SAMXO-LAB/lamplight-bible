/**
 * One scene of a chapter's picture story: [verses, caption, scene].
 * - verses:  the verse range the scene shows, e.g. "1-5" or "26".
 * - caption: what happens, in plain words (editorial, not Scripture). Shown under the picture.
 * - scene:   the drawing, in the scene language of src/components/story/cartoon/vocab.ts,
 *            e.g. "garden day man:walk> woman:reach< tree-fruit snake".
 */
export type Panel = readonly [verses: string, caption: string, scene: string];

export interface BookStoryboard {
  chapters: Record<number, readonly Panel[]>;
}
