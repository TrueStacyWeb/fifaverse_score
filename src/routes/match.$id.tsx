import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMatch } from "@/lib/queries";
import { useAuth } from "@/components/AuthProvider";
import { CountdownFlip } from "@/components/CountdownFlip";
import { flagUrl, stageLabel } from "@/lib/match";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";

export const Route = createFileRoute("/match/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Match — FifaWorldCup2026` },
      { name: "description", content: `Live broadcast page for match ${params.id} of the FIFA World Cup 2026.` },
    ],
  }),
  component: MatchPage,
});

function MatchPage() {
  const { id } = Route.useParams();
  const { data: match, isLoading } = useMatch(id);

  if (isLoading) {
    return <div className="mx-auto max-w-7xl px-4 py-16"><div className="h-96 bg-surface-2 rounded-xl animate-pulse" /></div>;
  }
  if (!match) throw notFound();

  const isLive = match.status === "live" || match.is_on_air;
  const home = match.home_team?.name ?? match.home_label ?? "TBD";
  const away = match.away_team?.name ?? match.away_label ?? "TBD";

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-8 md:py-12">
      <Link to="/schedule" className="text-sm font-display font-semibold text-muted-foreground hover:text-foreground transition-colors">← All matches</Link>

      <div className="mt-6 mb-8">
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          {isLive ? <span className="badge-live">LIVE</span> : match.status === "finished" ? <span className="text-eyebrow text-finished">Full Time</span> : <span className="text-eyebrow text-upcoming">Upcoming</span>}
          <span className="text-eyebrow">{stageLabel(match.stage)}{match.group_letter ? ` · Group ${match.group_letter}` : ""}</span>
        </div>
        <h1 className="font-display text-3xl md:text-5xl font-black tracking-tight">{home} vs {away}</h1>
        <p className="text-muted-foreground mt-2">{match.venue} · {match.city} · {new Date(match.kickoff_at).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}</p>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-8">
        <div>
          {isLive && match.hls_url ? (
            <LiveCta hlsUrl={match.hls_url} home={home} away={away} />
          ) : (
            <PreStreamCard match={match} />
          )}

          <div className="card-elevated mt-6 p-6">
            <div className="grid grid-cols-3 items-center gap-4">
              <TeamColumn code={match.home_team_code} name={home} score={match.home_score} />
              <div className="text-center">
                <div className="text-eyebrow">{isLive ? "Live" : match.status === "finished" ? "Final" : "Kickoff"}</div>
                {match.status === "scheduled" && (
                  <div className="font-mono font-bold mt-2">{new Date(match.kickoff_at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</div>
                )}
              </div>
              <TeamColumn code={match.away_team_code} name={away} score={match.away_score} />
            </div>
          </div>

          {match.preview_text && (
            <div className="mt-6">
              <div className="text-eyebrow mb-2">Match preview</div>
              <p className="text-foreground/80 leading-relaxed">{match.preview_text}</p>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          {match.status === "scheduled" && (
            <ReminderCard match={match} />
          )}
        </aside>
      </div>
    </div>
  );
}

function LiveCta({ hlsUrl, home, away }: { hlsUrl: string; home: string; away: string }) {
  return (
    <div className="rounded-xl border border-live/30 bg-gradient-to-br from-live/10 to-primary/5 p-8 md:p-12 text-center">
      <span className="badge-live mb-4 inline-block">LIVE NOW</span>
      <h2 className="font-display text-2xl md:text-3xl font-black mt-2">{home} vs {away}</h2>
      <p className="text-muted-foreground mt-3 text-sm max-w-md mx-auto">
        The stream is hosted off-site. Click below to open the live broadcast in a new tab.
      </p>
      <a
        href={hlsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center gap-2 px-7 py-3.5 bg-live text-live-foreground font-display font-black uppercase tracking-wider text-sm rounded-md hover:opacity-90 transition-opacity"
      >
        Watch Live <ExternalLink className="size-4" />
      </a>
      <p className="text-[0.7rem] text-muted-foreground/70 mt-4 max-w-sm mx-auto">
        Opens in a new tab. Stream provided by an external host; FifaWorldCup2026 does not redistribute the broadcast.
      </p>
    </div>
  );
}

function PreStreamCard({ match }: { match: NonNullable<ReturnType<typeof useMatch>["data"]> }) {
  const home = match.home_team?.name ?? match.home_label ?? "TBD";
  const away = match.away_team?.name ?? match.away_label ?? "TBD";
  return (
    <div className="rounded-xl border border-border bg-primary text-primary-foreground p-8 md:p-12 text-center">
      <div className="text-eyebrow text-gold mb-4">Stream starts in</div>
      <div className="flex justify-center">
        <CountdownFlip targetIso={match.kickoff_at} size="md" />
      </div>
      <div className="mt-8 font-display font-bold opacity-80">{home} vs {away}</div>
      <div className="text-sm opacity-60 mt-1">Watch Live button appears at kickoff</div>
    </div>
  );
}

function TeamColumn({ code, name, score }: { code: string | null; name: string; score: number | null }) {
  const flag = flagUrl(code);
  return (
    <div className="text-center">
      <div className="size-16 md:size-20 mx-auto rounded-lg overflow-hidden bg-surface-2 border border-border">
        {flag && <img src={flag} alt="" className="w-full h-full object-cover" />}
      </div>
      <div className="font-display font-black mt-3 text-sm md:text-base">{name}</div>
      <div className="font-mono text-4xl md:text-5xl font-bold tabular-nums mt-1">
        {score ?? "–"}
      </div>
    </div>
  );
}

function ReminderCard({ match }: { match: NonNullable<ReturnType<typeof useMatch>["data"]> }) {
  const { user } = useAuth();
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("match_reminders").select("id").eq("user_id", user.id).eq("match_id", match.id).maybeSingle()
      .then(({ data }) => setSubscribed(!!data));
  }, [user, match.id]);

  function downloadIcs() {
    const start = new Date(match.kickoff_at);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const home = match.home_team?.name ?? match.home_label ?? "TBD";
    const away = match.away_team?.name ?? match.away_label ?? "TBD";
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FifaWorldCup2026//EN",
      "BEGIN:VEVENT", `UID:${match.id}@fifaworldcup2026`,
      `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
      `SUMMARY:${home} vs ${away} — Live broadcast`,
      `LOCATION:${match.venue}, ${match.city}`,
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `match-${match.match_number}.ics`; a.click();
    URL.revokeObjectURL(url);
  }

  async function toggleEmail() {
    if (!user) { toast.error("Sign in to get email reminders"); return; }
    setBusy(true);
    if (subscribed) {
      await supabase.from("match_reminders").delete().eq("user_id", user.id).eq("match_id", match.id);
      setSubscribed(false); toast.success("Reminder removed");
    } else {
      await supabase.from("match_reminders").insert({ user_id: user.id, match_id: match.id });
      setSubscribed(true); toast.success("We'll email you before kickoff");
    }
    setBusy(false);
  }

  return (
    <div className="card-elevated p-5">
      <div className="text-eyebrow mb-3">Don't miss it</div>
      <button
        onClick={toggleEmail}
        disabled={busy}
        className="w-full px-4 py-2.5 mb-2 font-display font-bold text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
      >
        {subscribed ? "✓ Email reminder set" : user ? "Get email reminder" : "Sign in for reminders"}
      </button>
      <button
        onClick={downloadIcs}
        className="w-full px-4 py-2.5 font-display font-bold text-sm rounded-md border border-border hover:bg-surface-2 transition-colors"
      >
        Add to calendar (.ics)
      </button>
    </div>
  );
}
