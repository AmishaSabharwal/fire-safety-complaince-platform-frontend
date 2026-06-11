import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { getDashboardStats } from "@/services/reports";
import { listBuildingSurveys } from "@/services/surveys";
import { listWorkOrders } from "@/services/workOrders";
import {
  getFinanceKPIs,
  FinanceKPIResponse,
  getAssetComplianceKPIs,
  AssetComplianceKPIResponse,
} from "@/services/dashboard";

export interface DashboardStats {
  totalCustomers: number;
  totalBuildings: number;
  totalAssets: number;
  complianceRate: number;
  activeSurveys: number;
  openWorkOrders: number;
  overdueWorkOrders: number;
  nonCompliantAssets: number;
  totalWorkOrders: number;
}

export interface RecentSurvey {
  id: string;
  building_name: string;
  customer_name: string;
  survey_date: string;
  status: string;
  surveyor_name: string | null;
}

export interface WorkOrder {
  id: string;
  status: string;
  priority: number | null;
  description: string | null;
  asset_reference: string;
  building_name: string;
}

export function useDashboardStats() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["dashboard-stats", user?.id],
    queryFn: async (): Promise<DashboardStats> => {
      return getDashboardStats();
    },
    enabled: !!user,
  });
}

export function useRecentSurveys() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["recent-surveys", user?.id],
    queryFn: async (): Promise<RecentSurvey[]> => {
      const data = await listBuildingSurveys({
        ordering: "-survey_date",
        page_size: 5,
      });
      return (data || []).map((item: any) => ({
        id: item.id,
        building_name: item.building_name || "Unknown",
        customer_name: item.customer_name || "Unknown",
        survey_date: item.survey_date,
        status: item.status,
        surveyor_name: item.surveyor_name || null,
      }));
    },
    enabled: !!user,
  });
}

export function useMySurveys(surveyorId: string | undefined) {
  return useQuery({
    queryKey: ["my-surveys", surveyorId],
    queryFn: async (): Promise<RecentSurvey[]> => {
      const data = await listBuildingSurveys({
        surveyor_id: surveyorId!,
        status__in: "draft,in_progress",
        ordering: "-survey_date",
        page_size: 10,
      });
      return (data || []).map((item: any) => ({
        id: item.id,
        building_name: item.building_name || "Unknown",
        customer_name: item.customer_name || "Unknown",
        survey_date: item.survey_date,
        status: item.status,
        surveyor_name: item.surveyor_name || null,
      }));
    },
    enabled: !!surveyorId,
  });
}

export function useMyWorkOrders(userId: string | undefined) {
  return useQuery({
    queryKey: ["my-work-orders", userId],
    queryFn: async (): Promise<WorkOrder[]> => {
      const data = await listWorkOrders({
        assigned_to: userId!,
        status__in: "created,in_progress",
        ordering: "-priority",
        page_size: 10,
      });
      return (data || []).map((item: any) => ({
        id: item.id,
        status: item.status,
        priority: item.priority,
        description: item.description,
        asset_reference: item.building_name || "Unknown",
        building_name: item.building_name || "Unknown",
      }));
    },
    enabled: !!userId,
  });
}

export function useAllWorkOrders() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["all-work-orders", user?.id],
    queryFn: async (): Promise<WorkOrder[]> => {
      const data = await listWorkOrders({
        status__in: "created,in_progress",
        ordering: "-priority",
        page_size: 5,
      });
      return (data || []).map((item: any) => ({
        id: item.id,
        status: item.status,
        priority: item.priority,
        description: item.description,
        asset_reference: item.building_name || "Unknown",
        building_name: item.building_name || "Unknown",
      }));
    },
    enabled: !!user,
  });
}

export function useFinanceKPIs(enabled: boolean = true) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["finance-kpis", user?.id],
    queryFn: async (): Promise<FinanceKPIResponse> => {
      return getFinanceKPIs();
    },
    enabled: !!user && enabled,
  });
}

export function useAssetComplianceKPIs(enabled: boolean = true) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["asset-compliance-kpis", user?.id],
    queryFn: async (): Promise<AssetComplianceKPIResponse> => {
      return getAssetComplianceKPIs();
    },
    enabled: !!user && enabled,
  });
}
