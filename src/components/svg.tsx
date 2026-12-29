import type { SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement>;

/** Kanvas ikon garis 24x24. */
export function Svg(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

/** Tulisan "Rp" di dalam ikon. */
export const Rp = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill="currentColor" stroke="none">
    Rp
  </text>
);
