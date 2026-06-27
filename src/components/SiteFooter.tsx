import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 md:px-6 py-12 grid grid-cols-2 md:grid-cols-3 gap-8">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="size-9 rounded-md bg-primary flex items-center justify-center">
              <span className="font-display font-black text-gold text-lg leading-none">26</span>
            </div>
            <span className="font-display font-black tracking-tight">FifaWorldCup2026</span>
          </div>
          <p className="text-sm text-muted-foreground max-w-sm">
            The unofficial personal live broadcast home of the FIFA World Cup 2026 — every match, every kick.
          </p>
        </div>
        <div>
          <div className="text-eyebrow mb-3">Tournament</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-gold transition-colors">Home</Link></li>
            <li><Link to="/schedule" className="hover:text-gold transition-colors">Full schedule</Link></li>
            <li><Link to="/teams" className="hover:text-gold transition-colors">Teams &amp; groups</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-eyebrow mb-3">About</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-gold transition-colors">About the broadcast</Link></li>
            <li><a href="mailto:hello@fifaworldcup2026.example" className="hover:text-gold transition-colors">Contact</a></li>
            <li><span className="text-muted-foreground">EN · ES · AR · FR · PT</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto max-w-7xl px-4 md:px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>© 2026 FifaWorldCup2026 · Personal broadcast project · Not affiliated with FIFA.</span>
          <span className="font-display font-bold uppercase tracking-wider">Live Broadcast</span>
        </div>
      </div>
    </footer>
  );
}
