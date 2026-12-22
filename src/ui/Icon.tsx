/** Eigene, schlichte Linien-Icons (24 × 24), alle mit derselben Strichstärke. */
const PATHS = {
  search: 'M17.500 11a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0ZM15.700 15.700l4.800 4.800',
  filter: 'M4 7h8.500M17.500 7H20M4 17h2.500M11.500 17H20M17.500 7a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM11.500 17a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z',
  star: 'm12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900-4.300-4.100 5.900-.8L12 3.500Z',
  back: 'M14.500 5.500 8 12l6.500 6.500',
  next: 'M9.500 5.500 16 12l-6.500 6.500',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'm5 12.500 4.500 4.500L19 7.500',
  close: 'm6 6 12 12M18 6 6 18',
  settings: 'm12 3 7.800 4.500v9L12 21l-7.800-4.500v-9L12 3ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  layers: 'm12 3.500 8.500 4.300L12 12 3.500 7.800 12 3.500ZM3.500 12.200 12 16.500l8.500-4.300M3.500 16.500l8.500 4.300 8.500-4.300',
  cube: 'm12 3 8 4.500v9L12 21l-8-4.500v-9L12 3ZM4 7.500l8 4.500 8-4.500M12 12v9',
  hammer: 'M10.800 6.300 14 3.200l6.800 6.800-3.100 3.100-6.900-6.800ZM12.600 9.700l-8.200 8.200a1.200 1.200 0 0 0 0 1.700 1.200 1.200 0 0 0 1.700 0l8.200-8.200',
  list: 'M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01',
  info: 'M20.500 12a8.500 8.500 0 1 1-17 0 8.500 8.500 0 0 1 17 0ZM12 11.500v4.500M12 8h.01',
  download: 'M12 4v11.500M7.500 11l4.500 4.500 4.500-4.500M5 20h14',
  upload: 'M12 15.500V4M7.500 8.500 12 4l4.500 4.500M5 20h14',
  external: 'M13.500 4.500h6v6M19.500 4.500 11 13M10 5.500H6A1.500 1.500 0 0 0 4.500 7v11A1.500 1.500 0 0 0 6 19.500h11a1.500 1.500 0 0 0 1.500-1.500v-4',
  warn: 'M12 4 2.800 19.500h18.400L12 4ZM12 10v4.500M12 17h.01',
  reset: 'M4.500 12a7.500 7.500 0 1 0 2.300-5.400L4.500 8.800M4.500 4v4.800h4.800',
  turn: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400l2.300 2.200M19.500 4v4.800h-4.800',
  mirror: 'M12 4v16M8.500 7.500v9.500h-5l5-9.500ZM15.500 7.500v9.500h5l-5-9.500Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1.100 1.100M17.300 17.300l1.100 1.100M5.600 18.400l1.100-1.100M17.300 6.700l1.100-1.100',
  fullscreen: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
} as const;

export type IconName = keyof typeof PATHS;

/** `filled` füllt die Fläche – nur für den Stern der Favoriten. */
export function Icon({ name, className = 'size-5', filled = false }: { name: IconName; className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d={PATHS[name]}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
