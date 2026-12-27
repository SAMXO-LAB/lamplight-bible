import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import type { AnyProp } from "@/components/story/cartoon/vocab";
import { ANIMALS } from "@/components/story/cartoon/Props";
import { animal } from "../painted/animals";
import { Sprites } from "../painted/brush";
import type { Light } from "../painted/light";
import { prop } from "../painted/props";

/** Painted units to a metre. */
export const UNIT = 140;

/**
 * A thing that has no model yet stands in the scene as the picture of it from the painted films,
 * painted again as it moves.
 */
export function cutout(name: AnyProp, l: Light, seed: number, wide: number, high: number) {
  const pad = 40, W = wide + pad * 2, H = high + pad * 2, k = Math.min(1.6, 512 / Math.max(W, H)), c = document.createElement("canvas");
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  const x = c.getContext("2d")!, sprites = new Sprites(1), map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace;
  const m = new Mesh(new PlaneGeometry(W / UNIT, H / UNIT), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: true }));
  m.position.y = (high + pad - H / 2) / UNIT; m.renderOrder = 2;
  let last = -9;
  const draw = (t: number) => {
    if (Math.abs(t - last) < 1 / 20) return;
    last = t; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, (W / 2) * k, (high + pad) * k); x.save();
    if (ANIMALS.has(name) || name === "calf") animal(x, name, t, l, false); else prop({ x, t, l, seed, sprites }, name);
    x.restore(); map.needsUpdate = true;
  };
  draw(0);
  return { mesh: m, draw };
}
