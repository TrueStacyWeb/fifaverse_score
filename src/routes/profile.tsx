import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTeams } from "@/lib/queries";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Account — FifaWorldCup2026" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { data: teams } = useTeams();
  const [username, setUsername] = useState("");
  const [country, setCountry] = useState("");
  const [favorite, setFavorite] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setUsername(data.username ?? "");
          setCountry(data.country_code ?? "");
          setFavorite(data.favorite_team_code ?? "");
        }
      });
  }, [user, loading, navigate]);

  async function save() {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({
      username, country_code: country || null, favorite_team_code: favorite || null,
    }).eq("id", user.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else toast.success("Profile updated");
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link to="/" className="text-sm font-display font-semibold text-muted-foreground hover:text-foreground">← Home</Link>
      <h1 className="font-display text-4xl font-black mt-4">Your account</h1>
      <p className="text-muted-foreground mt-2">{user.email}</p>

      <div className="card-elevated mt-8 p-6 space-y-4">
        <div>
          <label className="block text-xs font-display font-bold mb-1.5">Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full px-3 py-2.5 border border-border rounded-md bg-background" />
        </div>
        <div>
          <label className="block text-xs font-display font-bold mb-1.5">Country code (optional)</label>
          <input value={country} onChange={(e) => setCountry(e.target.value)} className="w-full px-3 py-2.5 border border-border rounded-md bg-background" placeholder="e.g. MX, US, BR" />
        </div>
        <div>
          <label className="block text-xs font-display font-bold mb-1.5">Favorite team</label>
          <select value={favorite} onChange={(e) => setFavorite(e.target.value)} className="w-full px-3 py-2.5 border border-border rounded-md bg-background">
            <option value="">— Choose —</option>
            {(teams ?? []).map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
          </select>
        </div>
        <button onClick={save} disabled={busy} className="px-5 py-2.5 bg-primary text-primary-foreground font-display font-bold rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors">
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
