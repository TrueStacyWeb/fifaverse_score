import { createFileRoute, Link } from "@tanstack/react-router";
import { useNextMatch, useMatches } from "@/lib/queries";
import { CountdownFlip } from "@/components/CountdownFlip";
import { MatchCard } from "@/components/MatchCard";
import { flagUrl, stageLabel } from "@/lib/match";
import { ExternalLink } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FifaWorldCup2026 — Live Broadcast" },
      { name: "description", content: "Live broadcasts of every FIFA World Cup 2026 match. Hosted by FifaWorldCup2026." },
    ],
  }),
  component: Home,
});

function Home() {
  const { data: next, isLoading } = useNextMatch();
  const { data: matches } = useMatches();

  const liveMatches = (matches ?? []).filter((m) => m.status === "live");
  const upcoming = (matches ?? []).filter((m) => m.status === "scheduled").slice(0, 6);

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-surface border-b border-border">
        <div className="absolute inset-0 pointer-events-none opacity-[0.04]"
             style={{ backgroundImage: "radial-gradient(circle at 50% 50%, var(--primary) 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
        <div className="relative mx-auto max-w-7xl px-4 md:px-6 py-10 md:py-24">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-px w-12 bg-gold" />
            <span className="text-eyebrow text-gold">Next Match</span>
          </div>

          {isLoading ? (
            <div className="h-72 animate-pulse bg-surface-2 rounded-xl" />
          ) : next ? (
            <NextMatchHero match={next} />
          ) : (
            <div className="py-16 text-center text-muted-foreground">No upcoming matches scheduled yet.</div>
          )}
        </div>
      </section>

      {/* LIVE NOW */}
      {liveMatches.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 md:px-6 py-12 md:py-16">
          <div className="flex items-end justify-between mb-6">
            <div>
              <span className="badge-live mb-3">LIVE NOW</span>
              <h2 className="font-display text-3xl md:text-4xl font-black">On air</h2>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {liveMatches.map((m) => <MatchCard key={m.id} match={m} />)}
          </div>
        </section>
      )}

      {/* UPCOMING */}
      <section className="mx-auto max-w-7xl px-4 md:px-6 py-12 md:py-16">
        <div className="flex items-end justify-between mb-6 gap-4">
          <div>
            <span className="text-eyebrow">Upcoming</span>
            <h2 className="font-display text-3xl md:text-4xl font-black mt-2">Next matches</h2>
          </div>
          <Link to="/schedule" className="font-display font-bold text-sm hover:text-gold transition-colors whitespace-nowrap">
            Full schedule →
          </Link>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {upcoming.map((m) => <MatchCard key={m.id} match={m} />)}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 md:px-6 py-16 text-center">
          <h2 className="font-display text-3xl md:text-5xl font-black tracking-tight">Never miss a match</h2>
          <p className="mt-4 text-primary-foreground/70 max-w-xl mx-auto">
            Create a free account to get email reminders before kickoff.
          </p>
          <Link to="/auth" className="mt-8 inline-flex items-center px-6 py-3 bg-gold text-gold-foreground font-display font-black uppercase tracking-wider text-sm rounded-md hover:opacity-90 transition-opacity">
            Create account
          </Link>
        </div>
      </section>
    </div>
  );
}

function NextMatchHero({ match }: { match: NonNullable<ReturnType<typeof useNextMatch>["data"]> }) {
  const isLive = match.status === "live" || match.is_on_air;
  const home = match.home_team?.name ?? match.home_label ?? "TBD";
  const away = match.away_team?.name ?? match.away_label ?? "TBD";
  const homeFlag = flagUrl(match.home_team_code);
  const awayFlag = flagUrl(match.away_team_code);

  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8 lg:gap-12 items-center">
      <div>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          {isLive ? <span className="badge-live">LIVE</span> : <span className="text-eyebrow text-upcoming">Upcoming</span>}
          <span className="text-eyebrow">{stageLabel(match.stage)}{match.group_letter ? ` · Group ${match.group_letter}` : ""}</span>
        </div>

        <div className="flex items-center gap-4 md:gap-6 mb-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-14 md:size-20 rounded-lg overflow-hidden bg-surface-2 border border-border shrink-0">
              {homeFlag && <img src={homeFlag} alt="" className="w-full h-full object-cover" />}
            </div>
            <span className="font-display text-2xl md:text-4xl font-black tracking-tight truncate">{home}</span>
          </div>
          <span className="font-display text-xl md:text-2xl font-black text-muted-foreground/40 shrink-0">vs</span>
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-14 md:size-20 rounded-lg overflow-hidden bg-surface-2 border border-border shrink-0">
              {awayFlag && <img src={awayFlag} alt="" className="w-full h-full object-cover" />}
            </div>
            <span className="font-display text-2xl md:text-4xl font-black tracking-tight truncate">{away}</span>
          </div>
        </div>

        <p className="mt-4 text-muted-foreground text-sm">
          {match.venue} · {match.city} · {new Date(match.kickoff_at).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
        </p>

        {match.preview_text && (
          <p className="mt-4 text-base text-foreground/80 max-w-xl">{match.preview_text}</p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {isLive && match.hls_url ? (
            <a
              href={match.hls_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-live text-live-foreground font-display font-black uppercase tracking-wider text-sm rounded-md hover:opacity-90 transition-opacity"
            >
              Watch Live <ExternalLink className="size-4" />
            </a>
          ) : (
            <Link to="/match/$id" params={{ id: match.id }} className="inline-flex items-center px-5 py-2.5 bg-primary text-primary-foreground font-display font-bold rounded-md hover:bg-primary/90 transition-colors">
              Match page
            </Link>
          )}
          <Link to="/schedule" className="inline-flex items-center px-5 py-2.5 border border-border bg-background font-display font-bold rounded-md hover:bg-surface-2 transition-colors">
            Full schedule
          </Link>
        </div>
      </div>

      <div className="card-elevated p-6 md:p-8">
        <div className="text-eyebrow mb-4 text-center">{isLive ? "Live since" : "Kicks off in"}</div>
        <div className="flex justify-center">
          <CountdownFlip targetIso={match.kickoff_at} size="md" />
        </div>
      </div>
    </div>
  );
}
