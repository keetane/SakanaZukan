import type { CSSProperties } from "react";
export function Icon({
  name,
  size = 24,
  className = "",
  style,
}: {
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const paths: Record<string, React.ReactNode> = {
    fish: (
      <>
        <path d="M18 12l4-5v10l-4-5C14 4 5 5 2 12c3 7 12 8 16 0Z" />
        <circle cx="7" cy="11" r=".7" />
        <path d="m10 6 4-3 2 5m-6 9 4 4 2-5" />
      </>
    ),
    sailboat: (
      <>
        <path d="M3 17h18l-3 4H6l-3-4Zm9-14v12H4L12 3Zm2 4 6 8h-6" />
      </>
    ),
    shell: (
      <>
        <path d="m12 21-8-8C-3 2 24-1 21 12l-9 9Zm0 0V5m0 16L7 6m5 15 5-15M7 21h10" />
      </>
    ),
    anchor: (
      <>
        <path d="M12 7v14M7 10h10M3 14c0 10 18 10 18 0m-18 0 3 2m15-2-3 2" />
        <circle cx="12" cy="4" r="3" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
      </>
    ),
    whale: (
      <>
        <path d="M4 10c2-5 12-4 13 1l5-4v7l-5-2C17 24 0 21 2 12Zm5-4V2m-3 2 3-2 3 2" />
        <circle cx="6" cy="12" r=".5" />
      </>
    ),
    book: (
      <>
        <path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-2-7-1-10 1Zm0 0v16" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h19M6 15l5-6 5 3 5-8" />
      </>
    ),
    settings: (
      <>
        <path d="M4 7h16M4 17h16" />
        <circle cx="9" cy="7" r="3" />
        <circle cx="16" cy="17" r="3" />
      </>
    ),
    arrow: <path d="m9 5 7 7-7 7" />,
    expand: <path d="M9 3H3v6m0-6 6 6m6-6h6v6m0-6-6 6M3 15v6h6m-6 0 6-6m12 0v6h-6m6 0-6-6" />,
    check: <path d="m4 12 5 5L20 6" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="3" />
        <path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2" />
      </>
    ),
    wave: <path d="M1 8c4-5 7 5 11 0s7 5 11 0M1 16c4-5 7 5 11 0s7 5 11 0" />,
    pause: (
      <>
        <path d="M8 5v14M16 5v14" />
      </>
    ),
    home: (
      <>
        <path d="m2 11 10-8 10 8M5 9v12h14V9m-10 12v-7h6v7" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {paths[name] ?? paths.fish}
    </svg>
  );
}
