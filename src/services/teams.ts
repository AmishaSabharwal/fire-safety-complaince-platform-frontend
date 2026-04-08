import { api, extractResults } from '@/lib/api';

export interface Team {
  id: string;
  name: string;
  description: string | null;
  lead: string | null;
  lead_name?: string;
  member_count?: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  team: string;
  user: string;
  user_name?: string;
  user_email?: string;
  role_in_team: string | null;
  joined_at: string;
  created_at: string;
}

export interface SiteVisit {
  id: string;
  building: string;
  building_name?: string;
  user: string;
  user_name?: string;
  visit_type: string;
  scheduled_date: string;
  notes: string | null;
  status: string;
  created_at: string;
}

export async function listTeams(params?: Record<string, any>): Promise<Team[]> {
  const res = await api.get<{ count: number; results: Team[] }>('/api/teams/', params);
  return extractResults(res);
}

export async function getTeam(id: string): Promise<Team> {
  const res = await api.get<{ data: Team }>(`/api/teams/${id}/`);
  return res.data;
}

export async function createTeam(data: Partial<Team>): Promise<Team> {
  const res = await api.post<{ data: Team }>('/api/teams/create/', data);
  return res.data;
}

export async function updateTeam(id: string, data: Partial<Team>): Promise<Team> {
  const res = await api.patch<{ data: Team }>(`/api/teams/${id}/update/`, data);
  return res.data;
}

export async function deleteTeam(id: string): Promise<void> {
  await api.delete(`/api/teams/${id}/delete/`);
}

// Members
export async function listTeamMembers(teamId: string): Promise<TeamMember[]> {
  const res = await api.get<{ data: TeamMember[] }>(`/api/teams/${teamId}/members/`);
  return res.data;
}

export async function addTeamMember(teamId: string, data: { user: string; role_in_team?: string }): Promise<TeamMember> {
  const res = await api.post<{ data: TeamMember }>(`/api/teams/${teamId}/members/`, data);
  return res.data;
}

export async function updateTeamMember(teamId: string, memberId: string, data: Partial<TeamMember>): Promise<TeamMember> {
  const res = await api.patch<{ data: TeamMember }>(`/api/teams/${teamId}/members/${memberId}/update/`, data);
  return res.data;
}

export async function removeTeamMember(teamId: string, memberId: string): Promise<void> {
  await api.delete(`/api/teams/${teamId}/members/${memberId}/`);
}

// Site Visits
export async function listSiteVisits(params?: Record<string, any>): Promise<SiteVisit[]> {
  const res = await api.get<{ count: number; results: SiteVisit[] }>('/api/site-visits/', params);
  return extractResults(res);
}

export async function createSiteVisit(data: Partial<SiteVisit>): Promise<SiteVisit> {
  const res = await api.post<{ data: SiteVisit }>('/api/site-visits/create/', data);
  return res.data;
}

export async function updateSiteVisit(id: string, data: Partial<SiteVisit>): Promise<SiteVisit> {
  const res = await api.patch<{ data: SiteVisit }>(`/api/site-visits/${id}/`, data);
  return res.data;
}
