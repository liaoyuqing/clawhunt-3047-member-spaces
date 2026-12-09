interface SpaceCoverProps {
  seed: string;
  name: string;
  className?: string;
  ratio?: string;
}

function hueFromSeed(seed: string): number {
  let hash = 7;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % 360;
}

export default function SpaceCover({ seed, name, className, ratio = '16/9' }: SpaceCoverProps) {
  const hue = hueFromSeed(seed);
  const hue2 = (hue + 42) % 360;
  return (
    <div
      className={className}
      style={{
        aspectRatio: ratio,
        backgroundImage: `linear-gradient(135deg, hsl(${hue} 58% 56%), hsl(${hue2} 62% 44%))`,
      }}
      role="img"
      aria-label={name}
    >
      <span>{name}</span>
    </div>
  );
}
