import { ImageResponse } from "next/og";
import { SceneArt } from "@/components/art/SceneArt";
import { ogFonts } from "@/lib/og/fonts";
import { flatten } from "@/lib/og/flatten";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static"; // The phone app's build has no server.

export const alt = "Bible Comet: not just reading the Bible, experiencing every chapter";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const art = await readFile(path.join(process.cwd(), "src/lib/brand/last-supper-og.png"));
  const artSrc = `data:image/png;base64,${art.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Cormorant" }}>
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex" }}>
          {flatten(<SceneArt scene={{ motif: "light", time: "dawn", water: true }} seed={77} size={size} />)}
        </div>
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", background: "linear-gradient(180deg, rgba(10,8,14,0.1) 0%, rgba(10,8,14,0.65) 100%)" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", width: "100%", padding: 72, color: "#fbf3e2", textAlign: "center" }}>
          <img src={artSrc} width={560} height={205} alt="" style={{ marginBottom: 18 }} />
          <div style={{ fontSize: 120, fontWeight: 600, lineHeight: 1 }}>Bible Comet</div>
          <div style={{ fontSize: 46, fontStyle: "italic", fontWeight: 500, marginTop: 18 }}>Not just reading the Bible. Experiencing every chapter.</div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
