import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;
const Svg = ({ d, ...props }: { d: string } & IconProps) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" {...props}>
    <path d={d} />
  </svg>
);

export const PlayIcon = (p: IconProps) => <Svg d="M8 5v14l11-7z" {...p} />;
export const PauseIcon = (p: IconProps) => <Svg d="M6 5h4v14H6zM14 5h4v14h-4z" {...p} />;
export const PrevIcon = (p: IconProps) => <Svg d="M6 6h2v12H6zm3.5 6L18 18V6z" {...p} />;
export const NextIcon = (p: IconProps) => <Svg d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" {...p} />;
export const VolumeIcon = (p: IconProps) => <Svg d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z" {...p} />;
export const MuteIcon = (p: IconProps) => <Svg d="M3 9v6h4l5 5V4L7 9zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z" {...p} />;
export const SettingsIcon = (p: IconProps) => <Svg d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7 7 0 0 0-1.7-1L15 3h-4l-.3 2.9a7 7 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7 7 0 0 0 1.7 1L11 21h4l.3-2.9a7 7 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" {...p} />;
export const PipIcon = (p: IconProps) => <Svg d="M3 5h18v14H3zm2 2v10h14V7zm7 5h6v4h-6z" {...p} />;
export const FullscreenIcon = (p: IconProps) => <Svg d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z" {...p} />;
export const ExitFullscreenIcon = (p: IconProps) => <Svg d="M8 4h2v6H4V8h4zm6 0h2v4h4v2h-6zM4 14h6v6H8v-4H4zm10 0h6v2h-4v4h-2z" {...p} />;
