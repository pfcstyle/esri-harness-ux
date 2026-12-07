import type { ReactNode, SVGProps } from "react";

export const iconNames = [
  "phone",
  "archive",
  "browser",
  "network",
  "grid",
  "tasks",
  "bot",
  "file",
  "activity",
  "settings",
  "bell",
  "menu",
  "chevron",
  "plus",
  "arrow",
  "clock",
  "check",
  "terminal",
  "branch",
  "shield",
  "bolt",
  "message",
  "folder",
  "users",
  "search",
  "play",
  "pause",
  "stop",
  "share",
  "lock",
  "x",
  "external",
  "info",
  "laptop",
  "moon",
] as const;
export type IconName = (typeof iconNames)[number];

const shapes: Record<IconName, ReactNode> = {
  phone: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <path d="M10 18h4" />
    </>
  ),
  archive: (
    <>
      <path d="M3 4h18v5H3zM5 9v12h14V9M9 13h6" />
    </>
  ),
  browser: (
    <>
      <rect x="2" y="3" width="20" height="18" rx="2" />
      <path d="M2 8h20M6 5.5h.01M9 5.5h.01" />
    </>
  ),
  network: (
    <>
      <rect x="8" y="2" width="8" height="6" rx="1" />
      <path d="M12 8v7M4 15h16M4 15v3M20 15v3" />
      <rect x="1" y="18" width="6" height="4" />
      <rect x="17" y="18" width="6" height="4" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  tasks: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="m8 12 2.5 2.5L16 9" />
    </>
  ),
  bot: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="3" />
      <path d="M12 3v4M8 13h.01M16 13h.01M9 17h6" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v5h5M8 13h8M8 17h6" />
    </>
  ),
  activity: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path
        d="m19.4 15 .1.1 1.5 1.2-1.6 2.8-1.9-.6a8 8 0 0 1-2 .9l-.4 2h-3.2l-.4-2a8 8 0 0 1-2-.9l-1.9.6L6 16.3l1.5-1.2a8 8 0 0 1 0-2.2L6 11.7l1.6-2.8 1.9.6a8 8 0 0 1 2-.9l.4-2h3.2l.4 2a8 8 0 0 1 2 .9l1.9-.6 1.6 2.8-1.5 1.2a8 8 0 0 1-.1 2.1Z"
        transform="translate(-1 -1) scale(.9)"
      />
    </>
  ),
  bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m4 12 5 5L20 6" />,
  terminal: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m6 9 3 3-3 3M12 15h5" />
    </>
  ),
  branch: (
    <>
      <circle cx="6" cy="4" r="2" />
      <circle cx="6" cy="20" r="2" />
      <circle cx="18" cy="7" r="2" />
      <path d="M6 6v12M18 9a6 6 0 0 1-6 6H6" />
    </>
  ),
  shield: (
    <>
      <path d="m12 2 8 4v6c0 5-3 8-8 10-5-2-8-5-8-10V6l8-4Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7l0-8Z" />,
  message: <path d="M4 4h16v13H8l-4 4V4Z" />,
  folder: <path d="M3 5h7l2 2h9v12H3V5Z" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2H3ZM17 5a3 3 0 0 1 0 6M16 14a5 5 0 0 1 5 5v1" />
    </>
  ),
  search: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 6 6" />
    </>
  ),
  play: <path d="m7 4 13 8-13 8V4Z" />,
  pause: <path d="M7 4v16M17 4v16" />,
  stop: <rect x="5" y="5" width="14" height="14" rx="2" />,
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.7 10.7 6.6-4.4m-6.6 7.4 6.6 4.4" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  x: <path d="M5 5 19 19M19 5 5 19" />,
  external: (
    <>
      <path d="M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7h.01" />
    </>
  ),
  laptop: (
    <>
      <rect x="4" y="4" width="16" height="12" rx="2" />
      <path d="M2 20h20l-2-4H4l-2 4Z" />
    </>
  ),
  moon: <path d="M20 14a8 8 0 0 1-10-10 8 8 0 1 0 10 10Z" />,
};

export function Icon({
  name,
  size = 16,
  ...props
}: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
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
      aria-hidden="true"
      {...props}
    >
      {shapes[name]}
    </svg>
  );
}
