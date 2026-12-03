const STAR_COUNT = 96;

function fract(value: number): number {
  return value - Math.floor(value);
}

/** Deterministic star field — identical on server and client, so no hydration mismatch. */
const STARS = Array.from({ length: STAR_COUNT }, (_, i) => {
  const a = fract(Math.sin(i * 12.9898) * 43758.5453);
  const b = fract(Math.sin(i * 78.233) * 12345.6789);
  const c = fract(Math.sin(i * 39.425) * 9876.5432);
  return {
    left: a * 100,
    top: b * 100,
    size: 0.7 + c * 1.9,
    delay: -(a * 7),
    duration: 4 + b * 6,
    opacity: 0.2 + c * 0.7,
  };
});

export function Starfield() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Nebula wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 80% at 12% -10%, rgba(92,242,189,0.10), transparent 55%), radial-gradient(110% 90% at 92% 4%, rgba(139,108,255,0.13), transparent 58%), radial-gradient(100% 70% at 50% 110%, rgba(72,110,255,0.08), transparent 60%)",
        }}
      />
      <div
        className="absolute -left-32 -top-24 h-[420px] w-[420px] rounded-full opacity-60 blur-[110px]"
        style={{
          background: "radial-gradient(circle, rgba(92,242,189,0.22), transparent 68%)",
          animation: "drift 26s ease-in-out infinite",
        }}
      />
      <div
        className="absolute -right-28 top-16 h-[380px] w-[380px] rounded-full opacity-70 blur-[100px]"
        style={{
          background: "radial-gradient(circle, rgba(150,120,255,0.26), transparent 68%)",
          animation: "drift 32s ease-in-out infinite reverse",
        }}
      />

      {/* Stars */}
      {STARS.map((star, index) => (
        <span
          key={index}
          className="absolute rounded-full bg-white"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: star.size,
            height: star.size,
            opacity: star.opacity,
            boxShadow: star.size > 2 ? "0 0 6px rgba(255,255,255,0.55)" : undefined,
            animation: `twinkle ${star.duration}s ease-in-out ${star.delay}s infinite`,
          }}
        />
      ))}

      {/* Grain + vignette */}
      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-soft-light"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E\")",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(130% 100% at 50% 40%, transparent 40%, rgba(5,6,10,0.55) 100%)",
        }}
      />
    </div>
  );
}
