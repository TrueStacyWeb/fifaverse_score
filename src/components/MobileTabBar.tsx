import { Link } from "@tanstack/react-router";
import { Home, CalendarDays, Users, User, Shield } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useLiveMatch } from "@/lib/queries";

export function MobileTabBar() {
  const { user, isAdmin } = useAuth();
  const { data: live } = useLiveMatch();

  const tabs = [
    { to: "/", label: "Home", icon: Home, exact: true as const },
    { to: "/schedule", label: "Schedule", icon: CalendarDays },
    { to: "/teams", label: "Teams", icon: Users },
    isAdmin
      ? { to: "/admin", label: "Admin", icon: Shield }
      : { to: user ? "/profile" : "/auth", label: user ? "Account" : "Sign in", icon: User },
  ] as const;

  return (
    <>
      {/* Floating LIVE pill — only when a match is on air */}
      {live && (
        <Link
          to="/match/$id"
          params={{ id: live.id }}
          className="md:hidden fixed left-1/2 -translate-x-1/2 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-live text-live-foreground shadow-lg shadow-live/30 animate-in fade-in slide-in-from-bottom-2"
        >
          <span className="size-1.5 rounded-full bg-current animate-pulse" />
          <span className="text-[0.7rem] font-display font-black uppercase tracking-widest">Live · Tap to watch</span>
        </Link>
      )}

      <nav
        aria-label="Primary"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-background/95 backdrop-blur-md border-t border-border"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="grid grid-cols-4">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <li key={t.to}>
                <Link
                  to={t.to}
                  activeOptions={"exact" in t ? { exact: t.exact } : undefined}
                  className="flex flex-col items-center justify-center gap-0.5 py-2 text-muted-foreground data-[status=active]:text-primary"
                >
                  <Icon className="size-5" />
                  <span className="text-[0.625rem] font-display font-bold tracking-wide">{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
