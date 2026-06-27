import { createFileRoute } from "@tanstack/react-router";
import { useMatches } from "@/lib/queries";
import { MatchCard } from "@/components/MatchCard";
import { useTeams } from "@/lib/queries";
import { useState, useMemo } from "react";
import type { MatchStatus, MatchStage } from "@/lib/match";

export const Route = createFileRoute("/schedule")({
  head: () => ({
    meta: [
      { title: "Schedule — FifaWorldCup2026" },
      { name: "description", content: "Full match schedule for the FIFA World Cup 2026 with kickoff times, venues and live status." },
    ],
  }),
  component: SchedulePage,
});

const STATUS_FILTERS: Array<{ id: "all" | MatchStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "live", label: "Live" },
  { id: "scheduled", label: "Upcoming" },
  { id: "finished", label: "Finished" },
];

const STAGE_FILTERS: Array<{ id: "all" | MatchStage; label: string }> = [
  { id: "all", label: "All stages" },
  { id: "group", label: "Group stage" },
  { id: "r16", label: "Round of 16" },
  { id: "qf", label: "QF" },
  { id: "sf", label: "SF" },
  { id: "final", label: "Final" },
];

function SchedulePage() {
  const { data: matches, isLoading } = useMatches();
  const { data: teams } = useTeams();
  const [status, setStatus] = useState<"all" | MatchStatus>("all");
  const [stage, setStage] = useState<"all" | MatchStage>("all");
  const [teamCode, setTeamCode] = useState<string>("all");

  const filtered = useMemo(() => {
    const list = (matches ?? []).filter((m) => {
      if (status !== "all" && m.status !== status) return false;
      if (stage !== "all" && m.stage !== stage) return false;
      if (teamCode !== "all" && m.home_team_code !== teamCode && m.away_team_code !== teamCode) return false;
      return true;
    });
    // group by date
    const groups = new Map<string, typeof list>();
    for (const m of list) {
      const dateKey = new Date(m.kickoff_at).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
      if (!groups.has(dateKey)) groups.set(dateKey, []);
      groups.get(dateKey)!.push(m);
    }
    return Array.from(groups.entries());
  }, [matches, status, stage, teamCode]);

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-10 md:py-14">
      <div className="mb-8">
        <span className="text-eyebrow">Tournament Schedule</span>
        <h1 className="font-display text-4xl md:text-5xl font-black mt-2">Every match</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          The full FIFA World Cup 2026 calendar. Click any match to open its match page.
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-4 mb-8 sticky top-14 md:top-16 z-30 bg-background/90 backdrop-blur-md py-4 -mx-4 px-4 md:-mx-6 md:px-6 border-b border-border">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setStatus(f.id)}
              className={`px-3.5 py-1.5 text-xs font-display font-bold uppercase tracking-wider rounded-md transition-colors ${
                status === f.id ? "bg-primary text-primary-foreground" : "bg-surface-2 text-foreground/70 hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {STAGE_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setStage(f.id)}
              className={`px-3 py-1.5 text-xs font-display font-semibold rounded-md transition-colors ${
                stage === f.id ? "bg-gold text-gold-foreground" : "border border-border hover:bg-surface-2"
              }`}
            >
              {f.label}
            </button>
          ))}
          <select
            value={teamCode}
            onChange={(e) => setTeamCode(e.target.value)}
            className="ml-auto px-3 py-1.5 text-xs font-display font-semibold rounded-md border border-border bg-background"
          >
            <option value="all">All teams</option>
            {(teams ?? []).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-32 animate-pulse bg-surface-2 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">No matches match these filters.</div>
      ) : (
        <div className="space-y-10">
          {filtered.map(([date, list]) => (
            <div key={date}>
              <div className="mb-4 flex items-center gap-3 sticky top-[8.5rem] md:top-[9.5rem] z-20 bg-background/95 backdrop-blur-sm py-2 -mx-4 px-4 md:-mx-6 md:px-6">
                <h2 className="font-display text-base md:text-lg font-bold truncate">{date}</h2>
                <div className="h-px flex-1 bg-border" />
                <span className="text-eyebrow shrink-0">{list.length} {list.length === 1 ? "match" : "matches"}</span>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {list.map((m) => <MatchCard key={m.id} match={m} />)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
