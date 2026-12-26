/** Each page fades in on navigation. Opacity only, so sticky and fixed elements are not disturbed. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
