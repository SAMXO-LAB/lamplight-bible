import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Satori only accepts intrinsic elements inside <svg>. Expand function components
 * and fragments into their rendered intrinsic tree (they are pure, hook-free SVG helpers).
 */
export function flatten(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map(flatten);
  if (!isValidElement(node)) return node;
  const el = node as ReactElement<{ children?: ReactNode }>;
  if (typeof el.type === "function") return flatten((el.type as (p: unknown) => ReactNode)(el.props));
  if ((el.type as unknown) === Fragment) return Children.toArray(el.props.children).map(flatten);
  if (el.props.children === undefined) return el;
  return cloneElement(el, undefined, ...Children.toArray(el.props.children).map(flatten));
}
