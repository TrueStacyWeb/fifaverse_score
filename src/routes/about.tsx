import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — FifaWorldCup2026" },
      { name: "description", content: "About the FifaWorldCup2026 live broadcast." },
      { property: "og:title", content: "About — FifaWorldCup2026" },
      { property: "og:description", content: "An independent fan-run live broadcast home for the 2026 FIFA World Cup." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 md:px-6 py-14">
      <span className="text-eyebrow text-gold">About</span>
      <h1 className="font-display text-4xl md:text-5xl font-black mt-2 mb-6">The Broadcast</h1>
      <div className="prose prose-lg max-w-none space-y-5 text-foreground/85">
        <p className="text-xl leading-relaxed">
          FifaWorldCup2026 is a personal live broadcast home for the 2026 FIFA World Cup — every match, every kick, with one host bringing live commentary from the first whistle in Mexico City to the final in New Jersey.
        </p>
        <p>
          Built for fans who want broadcast-quality coverage without the corporate gloss. Tune in to the live stream, browse the full schedule, and never miss a kickoff with email reminders.
        </p>
        <p>
          This is an independent project. Not affiliated with FIFA, any participating federation, or any official broadcast partner. All trademarks remain property of their respective owners.
        </p>
      </div>
      <Link to="/" className="mt-10 inline-block font-display font-bold hover:text-gold transition-colors">← Back to home</Link>
    </div>
  );
}
