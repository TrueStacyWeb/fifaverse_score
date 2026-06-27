import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { flagUrl, stageLabel, type MatchWithTeams } from "@/lib/match";

function formatKickoff(iso: string) {
  const d = new Date(iso);
  return {
    time: d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
    date: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
  };
}

function TeamSide({
  code, name, align,
}: {
  code: string | null;
  name: string;
  align: "left" | "right";
}) {
  const flag = flagUrl(code);
  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${align === "right" ? "flex-row-reverse text-right" : ""}`}>
      <div className="size-11 md:size-12 rounded-md overflow-hidden bg-surface-2 border border-border flex items-center justify-center shrink-0 shadow-sm">
        {flag ? (
          <img src={flag} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <span className="text-eyebrow">TBD</span>
        )}
      </div>
      <div className="min-w-0">
        <div className="font-display font-black text-sm md:text-base leading-tight truncate">{name}</div>
        <div className="text-[0.625rem] tracking-widest uppercase text-muted-foreground font-display font-bold">
          {align === "left" ? "Home" : "Away"}
        </div>
      </div>
    </div>
  );
}

export function MatchCard({ match }: { match: MatchWithTeams }) {
  const { time, date } = formatKickoff(match.kickoff_at);
  const homeName = match.home_team?.name ?? match.home_label ?? "TBD";
  const awayName = match.away_team?.name ?? match.away_label ?? "TBD";
  const isLive = match.status === "live" || match.is_on_air;
  const isFinished = match.status === "finished";
  const hasScores = match.home_score !== null && match.away_score !== null;

  return (
    <Link
      to="/match/$id"
      params={{ id: match.id }}
      className={`card-elevated block p-4 md:p-5 group relative active:scale-[0.99] transition-transform ${isLive ? "ring-2 ring-live/40" : ""}`}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="text-eyebrow truncate">
          {stageLabel(match.stage)}{match.group_letter ? ` · Grp ${match.group_letter}` : ""}
        </span>
        {isLive ? (
          <span className="badge-live shrink-0">LIVE</span>
        ) : isFinished ? (
          <span className="text-[0.625rem] tracking-widest uppercase font-display font-bold text-finished shrink-0">Full Time</span>
        ) : (
          <span className="font-mono text-xs font-semibold text-upcoming shrink-0">{date} · {time}</span>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <TeamSide code={match.home_team_code} name={homeName} align="left" />
        {hasScores ? (
          <div className="font-mono text-2xl md:text-3xl font-black tabular-nums shrink-0 px-2">
            {match.home_score}<span className="text-muted-foreground/40 mx-1">–</span>{match.away_score}
          </div>
        ) : (
          <div className="text-eyebrow text-muted-foreground/40 shrink-0">vs</div>
        )}
        <TeamSide code={match.away_team_code} name={awayName} align="right" />
      </div>

      <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground gap-3">
        <span className="truncate min-w-0">{match.venue} · {match.city}</span>
        {isLive && match.hls_url ? (
          <a
            href={match.hls_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 font-display font-bold text-live hover:opacity-80 shrink-0"
          >
            Watch Live <ExternalLink className="size-3" />
          </a>
        ) : (
          <span className="font-mono font-semibold text-primary group-hover:text-gold transition-colors shrink-0">View →</span>
        )}
      </div>
    </Link>
  );
}
