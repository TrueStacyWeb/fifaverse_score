import { createFileRoute } from "@tanstack/react-router";
import { useTeams } from "@/lib/queries";
import { flagUrl } from "@/lib/match";

export const Route = createFileRoute("/teams")({
  head: () => ({
    meta: [
      { title: "Teams — FifaWorldCup2026" },
      { name: "description", content: "All 48 teams competing at the FIFA World Cup 2026, grouped by group stage." },
    ],
  }),
  component: TeamsPage,
});

function TeamsPage() {
  const { data: teams, isLoading } = useTeams();

  const byGroup = new Map<string, typeof teams>();
  (teams ?? []).forEach((t) => {
    const g = t.group_letter ?? "?";
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g)!.push(t);
  });
  const groups = Array.from(byGroup.entries()).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-10 md:py-14">
      <span className="text-eyebrow">48 Nations · 12 Groups</span>
      <h1 className="font-display text-4xl md:text-5xl font-black mt-2 mb-2">Teams</h1>
      <p className="text-muted-foreground max-w-2xl mb-10">Every team competing for football's biggest prize across the United States, Canada and Mexico.</p>

      {isLoading ? (
        <div className="h-96 bg-surface-2 rounded-xl animate-pulse" />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map(([g, list]) => (
            <div key={g} className="card-elevated p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="size-9 rounded-md bg-primary text-gold flex items-center justify-center font-display font-black">{g}</div>
                <h2 className="font-display font-black text-xl">Group {g}</h2>
              </div>
              <ul className="space-y-2.5">
                {(list ?? []).map((t) => {
                  const flag = flagUrl(t.code);
                  return (
                    <li key={t.code} className="flex items-center gap-3">
                      <div className="size-7 rounded overflow-hidden bg-surface-2 border border-border shrink-0">
                        {flag && <img src={flag} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <span className="font-display font-semibold flex-1">{t.name}</span>
                      <span className="text-xs font-mono text-muted-foreground">#{t.fifa_rank ?? "–"}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
