import type { Metadata } from "next";
import { CartoonScene } from "@/components/story/cartoon/CartoonScene";

export const metadata: Metadata = { title: "Scene lab", robots: { index: false } };

const SAMPLES = [
  "garden day man:walk> woman:reach< tree-fruit snake flowers",
  "void night spirit rays",
  "field day ark rainbow man:pray elder:look woman sheep*3 dove",
  "desert night elder:look< stars bigstar tent",
  "wilderness day elder:walk> boy:carry< mountain donkey",
  "sea day crowd:walk seawall prophet:lead<@38",
  "palace day pharaoh:sit< man:bow> throne",
  "hills night shepherd:sleep shepherd:look angel:stand<@70 sheep*4 rays",
  "lake storm boat disciples:weep jesus:sleep lightning rain waves",
  "city day jesus:teach crowd:look palm donkey",
  "hills dusk crosses crowd:weep darkness",
  "garden dawn tomb angel:point< woman:weep> rays",
];

export default function SceneLab() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <h1 className="display text-4xl text-ink">Scene lab</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {SAMPLES.map((s, i) => (
          <figure key={s}>
            <CartoonScene scene={s} seed={1000 + i * 77} className="aspect-video w-full rounded-2xl" />
            <figcaption className="mt-2 font-mono text-xs text-muted">{s}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
