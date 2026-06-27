// Match domain helpers used across components
export type MatchStage = "group" | "r32" | "r16" | "qf" | "sf" | "third" | "final";
export type MatchStatus = "scheduled" | "live" | "finished";

export interface Team {
  code: string;
  name: string;
  group_letter: string | null;
  fifa_rank: number | null;
  confederation: string | null;
}

export interface Match {
  id: string;
  match_number: number;
  stage: MatchStage;
  group_letter: string | null;
  kickoff_at: string;
  venue: string;
  city: string;
  home_team_code: string | null;
  away_team_code: string | null;
  home_label: string | null;
  away_label: string | null;
  home_score: number | null;
  away_score: number | null;
  status: MatchStatus;
  hls_url: string | null;
  is_on_air: boolean;
  preview_text: string | null;
}

export interface MatchWithTeams extends Match {
  home_team: Team | null;
  away_team: Team | null;
}

const stageLabels: Record<MatchStage, string> = {
  group: "Group Stage",
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "Quarterfinal",
  sf: "Semifinal",
  third: "Third Place Playoff",
  final: "Final",
};

export function stageLabel(s: MatchStage) {
  return stageLabels[s];
}

// Country code -> ISO alpha-2 used by flagcdn.com (the team `code` in DB is FIFA-style)
const codeToIso: Record<string, string> = {
  mex: "mx", can: "ca", usa: "us", ecu: "ec", arg: "ar", bra: "br", uru: "uy",
  col: "co", par: "py", fra: "fr", eng: "gb-eng", esp: "es", ger: "de", por: "pt",
  ned: "nl", bel: "be", ita: "it", cro: "hr", sui: "ch", aut: "at", den: "dk",
  nor: "no", pol: "pl", tur: "tr", mar: "ma", sen: "sn", alg: "dz", egy: "eg",
  nga: "ng", civ: "ci", tun: "tn", cmr: "cm", jpn: "jp", kor: "kr", irn: "ir",
  aus: "au", sau: "sa", uzb: "uz", qat: "qa", jor: "jo", nzl: "nz", crc: "cr",
  pan: "pa", hai: "ht", jam: "jm", cpv: "cv", gha: "gh", rsa: "za",
};

export function flagUrl(teamCode: string | null | undefined): string | null {
  if (!teamCode) return null;
  const iso = codeToIso[teamCode];
  if (!iso) return null;
  // flagcdn.com — public, free, CC0 flag images
  return `https://flagcdn.com/w160/${iso}.png`;
}

export function teamDisplay(m: { home_team?: Team | null; home_label?: string | null }): string {
  return m.home_team?.name ?? m.home_label ?? "TBD";
}
