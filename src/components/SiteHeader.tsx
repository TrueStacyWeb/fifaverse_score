import { Link, useRouter } from "@tanstack/react-router";
import { useAuth } from "./AuthProvider";
import { useLiveMatch } from "@/lib/queries";

export function SiteHeader() {
  const { user, isAdmin, signOut } = useAuth();
  const { data: live } = useLiveMatch();
  const router = useRouter();

  const nav = [
    { to: "/", label: "Home" },
    { to: "/schedule", label: "Schedule" },
    { to: "/teams", label: "Teams" },
    { to: "/about", label: "About" },
  ] as const;

  return (
    <header
      className="sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-border"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto max-w-7xl px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-6">
        <Link to="/" className="flex items-center gap-2.5 shrink-0 min-w-0">
          <div className="size-9 rounded-md bg-primary flex items-center justify-center shrink-0">
            <span className="font-display font-black text-gold text-lg leading-none">26</span>
          </div>
          <div className="flex flex-col leading-none min-w-0">
            <span className="font-display font-black text-sm tracking-tight truncate">FifaWorldCup2026</span>
            <span className="text-[0.625rem] tracking-[0.18em] uppercase text-muted-foreground font-display font-bold hidden sm:inline">Live Broadcast</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="px-3 py-2 text-sm font-display font-semibold rounded-md text-foreground/80 hover:text-foreground hover:bg-surface-2 transition-colors data-[status=active]:text-primary data-[status=active]:bg-surface-2"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {live && (
            <Link
              to="/match/$id"
              params={{ id: live.id }}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-live/10 border border-live/30 hover:bg-live/20 transition-colors"
              aria-label="Live match"
            >
              <span className="badge-live">LIVE</span>
              <span className="hidden lg:inline text-xs font-display font-bold truncate max-w-[14ch]">
                {live.home_team?.name ?? live.home_label ?? "TBD"} v {live.away_team?.name ?? live.away_label ?? "TBD"}
              </span>
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" className="hidden md:inline-flex items-center px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider bg-gold text-gold-foreground rounded-md hover:opacity-90">
              Admin
            </Link>
          )}
          {user ? (
            <>
              <Link to="/profile" className="hidden md:inline-block text-sm font-display font-semibold hover:text-gold transition-colors">
                Account
              </Link>
              <button
                onClick={async () => { await signOut(); router.navigate({ to: "/" }); }}
                className="hidden md:inline-flex px-3 py-1.5 text-sm font-display font-semibold border border-border rounded-md hover:bg-surface-2"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link to="/auth" className="hidden md:inline-flex items-center px-4 py-2 text-sm font-display font-bold bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
