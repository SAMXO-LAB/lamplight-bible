import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Serialises a tree of pure SVG components to markup, for SVG files served as images.
 * (Route handlers may not import react-dom/server.) Function components are called
 * directly, so they must be pure and hook-free, like the cartoon scene helpers.
 */
const KEEP_CAMEL = new Set(["viewBox", "preserveAspectRatio", "gradientUnits", "gradientTransform", "patternUnits", "stdDeviation", "baseFrequency", "numOctaves", "textLength", "lengthAdjust", "markerWidth", "markerHeight", "refX", "refY", "pathLength", "maskUnits", "clipPathUnits", "primitiveUnits", "filterUnits", "spreadMethod", "startOffset", "tableValues", "kernelMatrix", "surfaceScale", "specularExponent", "diffuseConstant", "xChannelSelector", "yChannelSelector"]);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
const UNITLESS = new Set(["opacity", "fillOpacity", "strokeOpacity", "stopOpacity", "flexGrow", "zIndex", "fontWeight", "lineHeight"]);

function styleString(style: Record<string, unknown>) {
  return Object.entries(style)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k.startsWith("--") ? k : kebab(k)}:${typeof v === "number" && !UNITLESS.has(k) && v !== 0 ? `${v}px` : v}`)
    .join(";");
}

export function svgMarkup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return esc(String(node));
  if (Array.isArray(node)) return node.map(svgMarkup).join("");
  if (!isValidElement(node)) return "";
  const el = node as ReactElement<Record<string, unknown> & { children?: ReactNode }>;
  if (typeof el.type === "function") return svgMarkup((el.type as (p: unknown) => ReactNode)(el.props));
  if ((el.type as unknown) === Fragment) return svgMarkup(Children.toArray(el.props.children));
  const tag = el.type as string;
  let attrs = "";
  for (const [k, v] of Object.entries(el.props)) {
    if (k === "children" || k === "key" || v === undefined || v === null || v === false || typeof v === "function") continue;
    if (k === "style") { const s = styleString(v as Record<string, unknown>); if (s) attrs += ` style="${esc(s)}"`; continue; }
    const name = k === "className" ? "class" : k === "xlinkHref" ? "xlink:href" : KEEP_CAMEL.has(k) ? k : kebab(k);
    attrs += ` ${name}="${esc(String(v))}"`;
  }
  const kids = svgMarkup(Children.toArray(el.props.children));
  return kids ? `<${tag}${attrs}>${kids}</${tag}>` : `<${tag}${attrs}/>`;
}
