import { useEffect, useState } from "react";

function unitsBetween(target: Date, now: Date) {
  let diff = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diff / 86_400_000); diff -= days * 86_400_000;
  const hours = Math.floor(diff / 3_600_000); diff -= hours * 3_600_000;
  const minutes = Math.floor(diff / 60_000); diff -= minutes * 60_000;
  const seconds = Math.floor(diff / 1000);
  return { days, hours, minutes, seconds, isPast: target.getTime() <= now.getTime() };
}

interface Props {
  targetIso: string;
  size?: "lg" | "md" | "sm";
}

export function CountdownFlip({ targetIso, size = "lg" }: Props) {
  const target = new Date(targetIso);
  const [t, setT] = useState(() => unitsBetween(target, new Date()));

  useEffect(() => {
    const id = setInterval(() => setT(unitsBetween(target, new Date())), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetIso]);

  const tile =
    size === "lg" ? "w-16 h-20 sm:w-20 sm:h-24 md:w-24 md:h-28 text-4xl sm:text-5xl md:text-6xl" :
    size === "md" ? "w-14 h-16 sm:w-16 sm:h-20 text-3xl sm:text-4xl" :
                    "w-10 h-12 text-2xl";

  const Tile = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center gap-2">
      <div className={`flip-tile flex items-center justify-center font-mono font-bold tabular-nums text-foreground ${tile}`}>
        {String(value).padStart(2, "0")}
      </div>
      <span className="text-eyebrow">{label}</span>
    </div>
  );

  if (t.isPast) {
    return <div className="font-display text-2xl font-bold text-live">Match is live or starting soon</div>;
  }

  return (
    <div className="flex items-start gap-2 sm:gap-3 md:gap-5">
      <Tile value={t.days} label="Days" />
      <span className={`font-display font-bold text-muted-foreground/40 ${size === "lg" ? "text-4xl sm:text-5xl md:text-6xl mt-3 sm:mt-4" : "text-2xl sm:text-3xl mt-2"}`}>:</span>
      <Tile value={t.hours} label="Hrs" />
      <span className={`font-display font-bold text-muted-foreground/40 ${size === "lg" ? "text-4xl sm:text-5xl md:text-6xl mt-3 sm:mt-4" : "text-2xl sm:text-3xl mt-2"}`}>:</span>
      <Tile value={t.minutes} label="Min" />
      <span className={`font-display font-bold text-muted-foreground/40 ${size === "lg" ? "text-4xl sm:text-5xl md:text-6xl mt-3 sm:mt-4" : "text-2xl sm:text-3xl mt-2"}`}>:</span>
      <Tile value={t.seconds} label="Sec" />
    </div>
  );
}
