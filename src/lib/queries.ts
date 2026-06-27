import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Match, MatchStatus, MatchWithTeams, Team } from "@/lib/match";

async function fetchTeams(): Promise<Team[]> {
  const { data, error } = await supabase.from("teams").select("*").order("name");
  if (error) throw error;
  return data as Team[];
}

export function useTeams() {
  return useQuery({ queryKey: ["teams"], queryFn: fetchTeams, staleTime: 60_000 });
}

async function withTeams(matches: Match[]): Promise<MatchWithTeams[]> {
  const teams = await fetchTeams();
  const map = new Map(teams.map((t) => [t.code, t]));
  return matches.map((m) => ({
    ...m,
    home_team: m.home_team_code ? map.get(m.home_team_code) ?? null : null,
    away_team: m.away_team_code ? map.get(m.away_team_code) ?? null : null,
  }));
}

async function fetchMatches(filter?: { status?: MatchStatus[] }): Promise<MatchWithTeams[]> {
  let q = supabase.from("matches").select("*").order("kickoff_at");
  if (filter?.status?.length) q = q.in("status", filter.status);
  const { data, error } = await q;
  if (error) throw error;
  return withTeams((data ?? []) as Match[]);
}

export function useMatches(filter?: { status?: MatchStatus[] }) {
  return useQuery({
    queryKey: ["matches", filter],
    queryFn: () => fetchMatches(filter),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useNextMatch() {
  return useQuery({
    queryKey: ["next-match"],
    queryFn: async (): Promise<MatchWithTeams | null> => {
      const live = await supabase
        .from("matches").select("*").eq("status", "live")
        .order("kickoff_at").limit(1).maybeSingle();
      let match: Match | null = (live.data as Match | null) ?? null;
      if (!match) {
        const nowIso = new Date().toISOString();
        const { data } = await supabase
          .from("matches").select("*")
          .eq("status", "scheduled").gte("kickoff_at", nowIso)
          .order("kickoff_at").limit(1).maybeSingle();
        match = (data as Match | null) ?? null;
      }
      if (!match) return null;
      const [withT] = await withTeams([match]);
      return withT;
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}

/** The single match currently ON AIR (if any). Powers the global LIVE badge. */
export function useLiveMatch() {
  return useQuery({
    queryKey: ["live-match"],
    queryFn: async (): Promise<MatchWithTeams | null> => {
      const { data } = await supabase
        .from("matches").select("*")
        .eq("status", "live")
        .order("kickoff_at").limit(1).maybeSingle();
      if (!data) return null;
      const [withT] = await withTeams([data as Match]);
      return withT;
    },
    staleTime: 10_000,
    refetchInterval: 20_000,
  });
}

export function useMatch(id: string) {
  return useQuery({
    queryKey: ["match", id],
    queryFn: async (): Promise<MatchWithTeams | null> => {
      const { data, error } = await supabase.from("matches").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const [withT] = await withTeams([data as Match]);
      return withT;
    },
    refetchInterval: 15_000,
  });
}
