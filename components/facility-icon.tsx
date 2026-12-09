const PATHS: Record<string, string> = {
  stage: 'M3 21h18M5 21V9.5l7-5 7 5v11.5M9 21v-6h6v6',
  sound: 'M3 12h2.2l2.3-6.3 3.2 12.6 3-9.3 2 3H18',
  wifi: 'M5.5 12.6a10 10 0 0 1 13 0M8.3 15.7a6 6 0 0 1 7.4 0M11 18.7a2.2 2.2 0 0 1 2 0',
  parking: 'M5 21V5.2A2.2 2.2 0 0 1 7.2 3h7.6A2.2 2.2 0 0 1 17 5.2V21H5zM9.2 17.2V8.4h3.4a2.6 2.6 0 0 1 0 5.2H9.2',
  catering: 'M7.5 3v6.6a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M9.5 12.2V21M16.5 3.2c-1.4 0-2.4 1.5-2.4 3.5s1 3.4 2.4 3.4v10.9',
  projector: 'M3.5 9.2h10a3 3 0 0 1 3 3v3.3a3 3 0 0 1-3 3H3.5zM17 10.2l3.6-2.1v7.8l-3.6-2.1M7.2 6.4V4.2h4',
  whiteboard: 'M4 4.5h16v11.5H4zM8 20h8M12 16v4',
  video: 'M3.5 6.2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v11.6a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2zM16 10.4l4.6-2.6v8.4l-4.6-2.6',
  lounge_seat: 'M5.5 11.4V7.2a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v4.2M5.5 11.4h13v4.8a2 2 0 0 1-2 2H7.5a2 2 0 0 1-2-2zM7.5 18.2V21M16.5 18.2V21',
  daylight: 'M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6zM12 1.8v2.1M12 20.1v2.1M4.4 4.4l1.5 1.5M18.1 18.1l1.5 1.5M1.8 12h2.1M20.1 12h2.1M4.4 19.6l1.5-1.5M18.1 5.9l1.5-1.5',
};

const DEFAULT_PATH = PATHS.whiteboard;

interface FacilityIconProps {
  code: string;
  className?: string;
}

export default function FacilityIcon({ code, className }: FacilityIconProps) {
  const d = PATHS[code] ?? DEFAULT_PATH;
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
