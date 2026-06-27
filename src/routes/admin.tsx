import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/components/AuthProvider";
import { useMatches, useTeams } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { MatchWithTeams, Team, MatchStage, MatchStatus } from "@/lib/match";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — FifaWorldCup2026" }] }),
  component: AdminPage,
});

type Tab = "matches" | "teams";

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("matches");

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  if (loading) return <div className="p-10">Loading…</div>;
  if (!user) return null;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="font-display text-3xl font-black">Admin access required</h1>
        <p className="mt-3 text-muted-foreground">
          Your account doesn't have admin permissions yet. To become the first admin, run this in the Cloud SQL editor:
        </p>
        <pre className="mt-4 bg-surface-2 p-4 rounded-md text-xs font-mono overflow-x-auto">
{`INSERT INTO public.user_roles (user_id, role)
VALUES ('${user.id}', 'admin');`}
        </pre>
        <Link to="/" className="mt-6 inline-block font-display font-bold hover:text-gold">← Back to home</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-10">
      <span className="text-eyebrow text-gold">Admin Dashboard</span>
      <h1 className="font-display text-4xl font-black mt-2 mb-2">Manage tournament</h1>
      <p className="text-muted-foreground mb-6">Edit matches, teams, fixtures, scores and live status. Changes go live immediately.</p>

      <div className="flex gap-2 mb-8 border-b border-border">
        {(["matches", "teams"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 font-display font-bold text-sm uppercase tracking-wider transition-colors border-b-2 -mb-px ${
              tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "matches" ? <MatchesAdmin /> : <TeamsAdmin />}
    </div>
  );
}

/* =================== MATCHES =================== */

function MatchesAdmin() {
  const { data: matches, refetch } = useMatches();
  const { data: teams } = useTeams();
  const [creating, setCreating] = useState(false);

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="text-eyebrow">{matches?.length ?? 0} matches</div>
        <button
          onClick={() => setCreating(true)}
          className="px-4 py-2 bg-primary text-primary-foreground font-display font-bold text-sm rounded-md hover:bg-primary/90"
        >
          + New match
        </button>
      </div>

      {creating && (
        <MatchEditor
          teams={teams ?? []}
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); refetch(); }}
        />
      )}

      <div className="space-y-2">
        {(matches ?? []).map((m) => (
          <MatchRow key={m.id} match={m} teams={teams ?? []} onChange={refetch} />
        ))}
      </div>
    </div>
  );
}

function MatchRow({ match, teams, onChange }: { match: MatchWithTeams; teams: Team[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const homeName = match.home_team?.name ?? match.home_label ?? "TBD";
  const awayName = match.away_team?.name ?? match.away_label ?? "TBD";

  return (
    <div className="card-elevated">
      <button onClick={() => setOpen(!open)} className="w-full p-4 flex items-center gap-4 text-left">
        <div className="text-xs font-mono text-muted-foreground w-10">#{match.match_number}</div>
        <div className="flex-1 font-display font-bold truncate">{homeName} vs {awayName}</div>
        <span className={`text-xs px-2 py-0.5 rounded font-display font-bold uppercase tracking-wider ${
          match.status === "live" ? "bg-live text-live-foreground" :
          match.status === "finished" ? "bg-surface-2 text-finished" :
          "bg-upcoming/10 text-upcoming"
        }`}>{match.status}</span>
        <span className="text-xs text-muted-foreground hidden md:inline">{new Date(match.kickoff_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
        <span className="text-muted-foreground">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="border-t border-border">
          <MatchEditor match={match} teams={teams} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); onChange(); }} />
        </div>
      )}
    </div>
  );
}

const STAGES: MatchStage[] = ["group", "r32", "r16", "qf", "sf", "third", "final"];
const STATUSES: MatchStatus[] = ["scheduled", "live", "finished"];

function MatchEditor({
  match, teams, onClose, onSaved,
}: { match?: MatchWithTeams; teams: Team[]; onClose: () => void; onSaved: () => void }) {
  const isNew = !match;
  const [form, setForm] = useState({
    match_number: match?.match_number ?? 1,
    stage: (match?.stage ?? "group") as MatchStage,
    group_letter: match?.group_letter ?? "",
    kickoff_at: match ? toLocalInput(match.kickoff_at) : "",
    venue: match?.venue ?? "",
    city: match?.city ?? "",
    home_team_code: match?.home_team_code ?? "",
    away_team_code: match?.away_team_code ?? "",
    home_label: match?.home_label ?? "",
    away_label: match?.away_label ?? "",
    home_score: match?.home_score?.toString() ?? "",
    away_score: match?.away_score?.toString() ?? "",
    status: (match?.status ?? "scheduled") as MatchStatus,
    hls_url: match?.hls_url ?? "",
    preview_text: match?.preview_text ?? "",
  });
  const [busy, setBusy] = useState(false);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function save() {
    if (!form.kickoff_at || !form.venue || !form.city) {
      toast.error("Kickoff, venue and city are required");
      return;
    }
    setBusy(true);
    const payload = {
      match_number: Number(form.match_number),
      stage: form.stage,
      group_letter: form.group_letter || null,
      kickoff_at: new Date(form.kickoff_at).toISOString(),
      venue: form.venue,
      city: form.city,
      home_team_code: form.home_team_code || null,
      away_team_code: form.away_team_code || null,
      home_label: form.home_label || null,
      away_label: form.away_label || null,
      home_score: form.home_score === "" ? null : parseInt(form.home_score, 10),
      away_score: form.away_score === "" ? null : parseInt(form.away_score, 10),
      status: form.status,
      is_on_air: form.status === "live",
      hls_url: form.hls_url || null,
      preview_text: form.preview_text || null,
    };
    const { error } = isNew
      ? await supabase.from("matches").insert(payload)
      : await supabase.from("matches").update(payload).eq("id", match!.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success(isNew ? "Match created" : "Saved"); onSaved(); }
  }

  async function remove() {
    if (!match) return;
    if (!confirm(`Delete match #${match.match_number}? This cannot be undone.`)) return;
    setBusy(true);
    const { error } = await supabase.from("matches").delete().eq("id", match.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Match deleted"); onSaved(); }
  }

  return (
    <div className={isNew ? "card-elevated p-5 mb-4 space-y-4" : "p-5 space-y-4"}>
      {isNew && <div className="text-eyebrow text-gold">New match</div>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Field label="Match #">
          <input type="number" value={form.match_number} onChange={(e) => set("match_number", Number(e.target.value))} className={inp} />
        </Field>
        <Field label="Stage">
          <select value={form.stage} onChange={(e) => set("stage", e.target.value as MatchStage)} className={inp}>
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Group">
          <input value={form.group_letter ?? ""} onChange={(e) => set("group_letter", e.target.value.toUpperCase().slice(0, 1))} placeholder="A" className={inp} />
        </Field>
        <Field label="Status">
          <select value={form.status} onChange={(e) => set("status", e.target.value as MatchStatus)} className={inp}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Kickoff (local)">
        <input type="datetime-local" value={form.kickoff_at} onChange={(e) => set("kickoff_at", e.target.value)} className={inp} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Venue"><input value={form.venue} onChange={(e) => set("venue", e.target.value)} className={inp} /></Field>
        <Field label="City"><input value={form.city} onChange={(e) => set("city", e.target.value)} className={inp} /></Field>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border">
        <div className="space-y-3">
          <div className="text-eyebrow">Home</div>
          <Field label="Team">
            <select value={form.home_team_code ?? ""} onChange={(e) => set("home_team_code", e.target.value)} className={inp}>
              <option value="">— TBD —</option>
              {teams.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
            </select>
          </Field>
          <Field label="Label (if TBD)">
            <input value={form.home_label ?? ""} onChange={(e) => set("home_label", e.target.value)} placeholder="e.g. Winner Group A" className={inp} />
          </Field>
          <Field label="Score">
            <input type="number" value={form.home_score} onChange={(e) => set("home_score", e.target.value)} className={inp} />
          </Field>
        </div>
        <div className="space-y-3">
          <div className="text-eyebrow">Away</div>
          <Field label="Team">
            <select value={form.away_team_code ?? ""} onChange={(e) => set("away_team_code", e.target.value)} className={inp}>
              <option value="">— TBD —</option>
              {teams.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
            </select>
          </Field>
          <Field label="Label (if TBD)">
            <input value={form.away_label ?? ""} onChange={(e) => set("away_label", e.target.value)} placeholder="e.g. Runner-up Group B" className={inp} />
          </Field>
          <Field label="Score">
            <input type="number" value={form.away_score} onChange={(e) => set("away_score", e.target.value)} className={inp} />
          </Field>
        </div>
      </div>

      <Field label="HLS stream URL (.m3u8) — opens externally on Watch Live">
        <input value={form.hls_url ?? ""} onChange={(e) => set("hls_url", e.target.value)} placeholder="https://stream.example.com/match.m3u8" className={`${inp} font-mono text-sm`} />
      </Field>

      <Field label="Preview text">
        <textarea value={form.preview_text ?? ""} onChange={(e) => set("preview_text", e.target.value)} rows={3} className={inp} />
      </Field>

      <div className="flex gap-2 pt-2">
        <button onClick={save} disabled={busy} className="px-5 py-2 bg-primary text-primary-foreground font-display font-bold rounded-md hover:bg-primary/90 disabled:opacity-50">
          {busy ? "Saving…" : isNew ? "Create match" : "Save changes"}
        </button>
        <button onClick={onClose} className="px-4 py-2 border border-border font-display font-bold rounded-md hover:bg-surface-2">Cancel</button>
        {!isNew && (
          <button onClick={remove} disabled={busy} className="ml-auto px-4 py-2 text-live font-display font-bold text-sm hover:underline">
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

/* =================== TEAMS =================== */

function TeamsAdmin() {
  const { data: teams, refetch } = useTeams();
  const [creating, setCreating] = useState(false);

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="text-eyebrow">{teams?.length ?? 0} teams</div>
        <button onClick={() => setCreating(true)} className="px-4 py-2 bg-primary text-primary-foreground font-display font-bold text-sm rounded-md hover:bg-primary/90">
          + New team
        </button>
      </div>

      {creating && (
        <TeamEditor onClose={() => setCreating(false)} onSaved={() => { setCreating(false); refetch(); }} />
      )}

      <div className="grid md:grid-cols-2 gap-2">
        {(teams ?? []).map((t) => (
          <TeamRow key={t.code} team={t} onChange={refetch} />
        ))}
      </div>
    </div>
  );
}

function TeamRow({ team, onChange }: { team: Team; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card-elevated">
      <button onClick={() => setOpen(!open)} className="w-full p-3 flex items-center gap-3 text-left">
        <span className="font-mono text-xs uppercase text-muted-foreground w-12">{team.code}</span>
        <span className="font-display font-bold flex-1 truncate">{team.name}</span>
        {team.group_letter && <span className="text-xs text-gold font-display font-bold">Grp {team.group_letter}</span>}
        <span className="text-muted-foreground">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="border-t border-border">
          <TeamEditor team={team} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); onChange(); }} />
        </div>
      )}
    </div>
  );
}

function TeamEditor({ team, onClose, onSaved }: { team?: Team; onClose: () => void; onSaved: () => void }) {
  const isNew = !team;
  const [form, setForm] = useState({
    code: team?.code ?? "",
    name: team?.name ?? "",
    group_letter: team?.group_letter ?? "",
    fifa_rank: team?.fifa_rank?.toString() ?? "",
    confederation: team?.confederation ?? "",
  });
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!form.code || !form.name) { toast.error("Code and name are required"); return; }
    setBusy(true);
    const payload = {
      code: form.code.toLowerCase().trim(),
      name: form.name.trim(),
      group_letter: form.group_letter ? form.group_letter.toUpperCase().slice(0, 1) : null,
      fifa_rank: form.fifa_rank === "" ? null : parseInt(form.fifa_rank, 10),
      confederation: form.confederation || null,
    };
    const { error } = isNew
      ? await supabase.from("teams").insert(payload)
      : await supabase.from("teams").update(payload).eq("code", team!.code);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success(isNew ? "Team created" : "Saved"); onSaved(); }
  }

  async function remove() {
    if (!team) return;
    if (!confirm(`Delete ${team.name}? Matches referencing this team will lose the reference.`)) return;
    setBusy(true);
    const { error } = await supabase.from("teams").delete().eq("code", team.code);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Team deleted"); onSaved(); }
  }

  return (
    <div className={isNew ? "card-elevated p-5 mb-4 space-y-3" : "p-5 space-y-3"}>
      {isNew && <div className="text-eyebrow text-gold">New team</div>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Code (e.g. bra)"><input value={form.code} disabled={!isNew} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} className={inp} /></Field>
        <Field label="Name"><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className={inp} /></Field>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Group"><input value={form.group_letter ?? ""} onChange={(e) => setForm((p) => ({ ...p, group_letter: e.target.value }))} className={inp} /></Field>
        <Field label="FIFA rank"><input type="number" value={form.fifa_rank} onChange={(e) => setForm((p) => ({ ...p, fifa_rank: e.target.value }))} className={inp} /></Field>
        <Field label="Confederation"><input value={form.confederation ?? ""} onChange={(e) => setForm((p) => ({ ...p, confederation: e.target.value }))} placeholder="UEFA, CONMEBOL…" className={inp} /></Field>
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={save} disabled={busy} className="px-5 py-2 bg-primary text-primary-foreground font-display font-bold rounded-md hover:bg-primary/90 disabled:opacity-50">
          {busy ? "Saving…" : isNew ? "Create" : "Save"}
        </button>
        <button onClick={onClose} className="px-4 py-2 border border-border font-display font-bold rounded-md hover:bg-surface-2">Cancel</button>
        {!isNew && (
          <button onClick={remove} disabled={busy} className="ml-auto px-4 py-2 text-live font-display font-bold text-sm hover:underline">
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

/* =================== shared =================== */

const inp = "w-full px-3 py-2 border border-border rounded-md bg-background font-display text-sm";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-display font-bold mb-1 text-muted-foreground uppercase tracking-wider">{label}</span>
      {children}
    </label>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
