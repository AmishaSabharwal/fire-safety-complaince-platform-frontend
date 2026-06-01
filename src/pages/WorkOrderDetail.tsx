import { useMemo, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getWorkOrder,
  updateWorkOrder,
  assignWorkOrder,
  listWorkOrderDefects,
  listWorkOrderDocuments,
} from "@/services/workOrders";
import { listTeams, listTeamMembers } from "@/services/teams";
import { api, extractResults } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Wrench,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  PlayCircle,
  ShieldCheck,
  Clock,
  DollarSign,
  Users,
  FileText,
  Building2,
  Camera,
  ChevronRight,
  ExternalLink,
  Pencil,
  X,
  Save,
  Activity,
  MapPin,
  ClipboardList,
  Shield,
  Package,
  RotateCcw,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { AvailabilityCalendar } from "@/components/common/AvailabilityCalendar";
import { DefectDetailDialog } from "@/components/work-orders/DefectDetailDialog";
import { WorkOrderTeamTab } from "@/components/work-orders/WorkOrderTeamTab";
import { WorkOrderHoursTab } from "@/components/work-orders/WorkOrderHoursTab";
import { WorkOrderActivityTab } from "@/components/work-orders/WorkOrderActivityTab";
import { WorkOrderDocumentsTab } from "@/components/work-orders/WorkOrderDocumentsTab";
import { WorkOrderMaterialsTab } from "@/components/work-orders/WorkOrderMaterialsTab";
import { ApprovalFlowWidget } from "@/components/work-orders/ApprovalFlowWidget";
import SignatureCanvas from "react-signature-canvas";

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; icon: any; step: number }
> = {
  created: {
    label: "Created",
    color: "bg-muted-foreground",
    icon: Clock,
    step: 0,
  },
  in_progress: {
    label: "In Progress",
    color: "bg-primary",
    icon: PlayCircle,
    step: 1,
  },
  completed: {
    label: "Completed",
    color: "bg-accent",
    icon: CheckCircle2,
    step: 2,
  },
  verified: {
    label: "Verified",
    color: "bg-status-compliant",
    icon: ShieldCheck,
    step: 3,
  },
};

const PRIORITY_CONFIG: Record<number, { label: string; class: string }> = {
  1: { label: "Low", class: "text-muted-foreground" },
  2: { label: "Medium", class: "text-primary" },
  3: { label: "High", class: "text-destructive" },
};

const SEV_STYLES: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/20",
  major:
    "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  minor:
    "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/20",
};

export default function WorkOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAdmin, isManagement, isComplianceOfficer } = useAuth();

  const [completionFirstName, setCompletionFirstName] = useState("");
  const [completionCheckIn, setCompletionCheckIn] = useState("");
  const [completionConfirmed, setCompletionConfirmed] = useState(false);
  const [hasCompletionSignature, setHasCompletionSignature] = useState(false);
  const completionSigCanvas = useRef<SignatureCanvas | null>(null);

  const completionNotes = useMemo(() => {
    const lines = [
      `Supervisor first name: ${completionFirstName || "—"}`,
      `Check-in: ${completionCheckIn || "—"}`,
      `Confirmed: ${completionConfirmed ? "Yes" : "No"}`,
      `Signature captured: ${hasCompletionSignature ? "Yes" : "No"}`,
    ];
    return lines.join("\n");
  }, [
    completionFirstName,
    completionCheckIn,
    completionConfirmed,
    hasCompletionSignature,
  ]);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedDefect, setSelectedDefect] = useState<any>(null);

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState("");
  const [editEstimatedCost, setEditEstimatedCost] = useState("");

  // ── Queries ──
  const {
    data: wo,
    isLoading,
    error: woError,
  } = useQuery({
    queryKey: ["work-order-detail", id],
    queryFn: async () => {
      try {
        return await getWorkOrder(id!);
      } catch (error) {
        console.error("Failed to fetch work order:", error);
        throw error;
      }
    },
    enabled: !!id,
    retry: 1,
  });

  const { data: teams = [] } = useQuery({
    queryKey: ["teams-list"],
    queryFn: async () => {
      try {
        return await listTeams();
      } catch (error) {
        console.error("Failed to fetch teams:", error);
        return [];
      }
    },
  });

  const { data: operationsUsers = [] } = useQuery({
    queryKey: ["operations-users"],
    queryFn: async () => {
      const res = await api.get<any>("/api/users/", { role: "operations" });
      return extractResults<any>(res);
    },
  });

  const assignedProfile = wo?.assigned_to_name
    ? { full_name: wo.assigned_to_name, email: null }
    : null;

  const assignedTeam = wo?.team_name ? { name: wo.team_name } : null;

  const { data: teamMemberIds = [] } = useQuery({
    queryKey: ["team-member-ids", selectedTeam],
    queryFn: async () => {
      const members = await listTeamMembers(selectedTeam);
      return members.map((m: any) => m.user);
    },
    enabled: !!selectedTeam && !selectedUser,
  });

  const floorId = (wo as any)?.floor_id || (wo as any)?.assets?.floors?.id;
  const { data: floorAssets = [] } = useQuery({
    queryKey: ["wo-floor-assets", floorId],
    queryFn: async () => {
      if (!floorId) return [];
      const res = await api.get<any>(`/api/assets/`, { floor: floorId });
      return extractResults<any>(res);
    },
    enabled: !!floorId,
  });

  // Team member user IDs for documents tab
  const { data: woTeamMemberIds = [] } = useQuery({
    queryKey: ["wo-team-member-ids", wo?.team, wo?.assigned_to],
    queryFn: async () => {
      if (!wo?.team) return wo?.assigned_to ? [wo.assigned_to] : [];
      const members = await listTeamMembers(wo.team);
      const ids = members.map((m: any) => m.user);
      if (wo.assigned_to && !ids.includes(wo.assigned_to))
        ids.push(wo.assigned_to);
      return ids;
    },
    enabled: !!wo,
  });

  // Documents for start-work gating
  const { data: woDocuments = [] } = useQuery({
    queryKey: ["wo-docs-gate", id],
    queryFn: async () => {
      return await listWorkOrderDocuments(id!);
    },
    enabled: !!id,
  });

  const { data: woSignatures = [] } = useQuery({
    queryKey: ["wo-sigs-gate", id],
    queryFn: async () => {
      try {
        const res = await api.get<{ data: any[] }>(
          `/api/work-orders/${id}/documents/signatures/`,
        );
        return Array.isArray(res)
          ? res
          : Array.isArray(res.data)
            ? res.data
            : [];
      } catch (error) {
        console.error("Failed to fetch signatures:", error);
        return [];
      }
    },
    enabled: !!id && woDocuments.length > 0,
  });

  const quotationId = (wo as any)?.quotation_id || (wo as any)?.quotation;
  const { data: linkedQuotation } = useQuery({
    queryKey: ["wo-quotation", quotationId],
    queryFn: async () => {
      if (!quotationId) return null;
      try {
        const res = await api.get<{ data: any }>(
          `/api/quotations/${quotationId}/`,
        );
        return res.data;
      } catch {
        return null;
      }
    },
    enabled: !!quotationId,
  });

  const { data: defects = [] } = useQuery({
    queryKey: ["work-order-defects", id],
    queryFn: async () => {
      const result = await listWorkOrderDefects(id!);
      return Array.isArray(result) ? result : [];
    },
    enabled: !!id,
  });

  // ── Mutations ──
  const updateMutation = useMutation({
    mutationFn: async (updates: Record<string, any>) => {
      await updateWorkOrder(id!, updates);
    },
    onSuccess: async () => {
      // Invalidate all related queries
      await queryClient.invalidateQueries({
        queryKey: ["work-order-detail", id],
      });
      await queryClient.invalidateQueries({ queryKey: ["work-orders"] });
      await queryClient.invalidateQueries({ queryKey: ["surveys"] });
      await queryClient.invalidateQueries({ queryKey: ["quotations"] });
      toast.success("Work order updated");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const handleAssign = () => {
    if (!selectedUser && !selectedTeam) {
      toast.error("Select a team or user");
      return;
    }
    const assignData: { assigned_to?: string; team?: string } = {};
    if (selectedUser) assignData.assigned_to = selectedUser;
    if (selectedTeam) assignData.team = selectedTeam;
    assignWorkOrder(id!, assignData)
      .then(async () => {
        await queryClient.invalidateQueries({
          queryKey: ["work-order-detail", id],
        });
        await queryClient.invalidateQueries({ queryKey: ["work-orders"] });
        await queryClient.invalidateQueries({ queryKey: ["teams"] });
        await queryClient.invalidateQueries({ queryKey: ["all-users"] });
        toast.success("Work order assigned");
      })
      .catch((err: any) => toast.error(err.message));
  };

  const handleComplete = () => {
    if (!completionFirstName.trim()) {
      toast.error("First Name is required");
      return;
    }
    if (!completionCheckIn) {
      toast.error("Check-In is required");
      return;
    }
    if (!completionConfirmed) {
      toast.error("Please confirm the statement");
      return;
    }
    if (!hasCompletionSignature) {
      toast.error("Supervisor Signature is required");
      return;
    }

    updateMutation.mutate({
      status: "completed",
      completed_at: new Date().toISOString(),
      completion_notes: completionNotes || null,
      actual_cost: null,
    });
  };

  const handleVerify = () => {
    updateMutation.mutate({
      status: "verified",
      verified_at: new Date().toISOString(),
      verified_by: user?.id || null,
    });
  };

  const startEditing = () => {
    if (!wo) return;
    setEditDescription(wo.description || "");
    setEditPriority(String(wo.priority || 1));
    setEditEstimatedCost(wo.estimated_cost ? String(wo.estimated_cost) : "");
    setIsEditing(true);
  };

  const cancelEditing = () => setIsEditing(false);

  const saveEdits = () => {
    updateMutation.mutate(
      {
        description: editDescription || null,
        priority: parseInt(editPriority) || 1,
        estimated_cost: editEstimatedCost
          ? parseFloat(editEstimatedCost)
          : null,
      },
      {
        onSuccess: () => {
          setIsEditing(false);
          queryClient.invalidateQueries({
            queryKey: ["work-order-detail", id],
          });
          toast.success("Work order updated");
        },
      },
    );
  };

  const canManage = isAdmin || isManagement;
  const canVerify = canManage || isComplianceOfficer;
  const isAssignedUser = wo?.assigned_to === user?.id;

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex justify-center py-16">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </AppLayout>
    );
  }

  if (woError) {
    return (
      <AppLayout>
        <div className="text-center py-16">
          <div className="text-destructive mb-2">Failed to load work order</div>
          <div className="text-sm text-muted-foreground">
            {(woError as any)?.message || "Unknown error"}
          </div>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate("/work-orders")}
          >
            Back to Work Orders
          </Button>
        </div>
      </AppLayout>
    );
  }

  if (!wo) {
    return (
      <AppLayout>
        <div className="text-center py-16 text-muted-foreground">
          Work order not found
        </div>
      </AppLayout>
    );
  }

  // Django API returns flattened data with _name fields; build compat objects
  const asset = (wo as any).assets || {
    id: (wo as any).asset_id,
    asset_reference: (wo as any).asset_reference,
    asset_type: (wo as any).asset_type,
  };
  const floor = (wo as any).assets?.floors || {
    id: (wo as any).floor_id,
    name: (wo as any).floor_name,
    floor_plan_url: (wo as any).floor_plan_url,
  };
  const building = (wo as any).assets?.floors?.buildings || {
    id: (wo as any).building_id || wo.building,
    name: wo.building_name,
    address: (wo as any).building_address,
  };
  const customer = (wo as any).assets?.floors?.buildings?.customers || {
    id: (wo as any).customer_id || wo.customer,
    name: wo.customer_name,
  };
  const survey =
    (linkedQuotation as any)?.building_survey ||
    (linkedQuotation as any)?.survey;
  const floorPlanUrl = floor?.floor_plan_url;

  // Ensure defects is always an array
  const defectsArray = Array.isArray(defects) ? defects : [];
  const completedDefects =
    defectsArray.filter((d) => d.status === "completed").length || 0;
  const totalDefects = defectsArray.length || 0;
  const progressPct =
    totalDefects > 0 ? Math.round((completedDefects / totalDefects) * 100) : 0;

  const statusStep = STATUS_CONFIG[wo.status]?.step || 0;
  const priority = PRIORITY_CONFIG[wo.priority || 1] || PRIORITY_CONFIG[1];

  const defectIds = defectsArray.map((d: any) => d.id) || [];

  // Documents signing gate
  const requiredDocs = woDocuments.filter((d: any) => d.required);
  const unsignedRequiredDocs = requiredDocs.filter((doc: any) => {
    const docSigs = woSignatures.filter((s: any) => s.document_id === doc.id);
    const signedByAll =
      woTeamMemberIds.length > 0 &&
      woTeamMemberIds.every((uid) =>
        docSigs.some((s: any) => s.user_id === uid),
      );
    return !signedByAll;
  });
  const docsBlocking =
    requiredDocs.length > 0 && unsignedRequiredDocs.length > 0;

  return (
    <AppLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* ── Header ── */}
        <div className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="mt-1 shrink-0"
            onClick={() => navigate("/work-orders")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1 flex-wrap">
              {customer && (
                <Link
                  to={`/customers/${customer.id}`}
                  className="hover:text-foreground"
                >
                  {customer.name}
                </Link>
              )}
              {building && (
                <>
                  <ChevronRight className="h-3 w-3" />
                  <Link
                    to={`/buildings/${building.id}`}
                    className="hover:text-foreground"
                  >
                    {building.name}
                  </Link>
                </>
              )}
              {floor && (
                <>
                  <ChevronRight className="h-3 w-3" />
                  <Link
                    to={`/floors/${floor.id}`}
                    className="hover:text-foreground"
                  >
                    {floor.name}
                  </Link>
                </>
              )}
              {asset && (
                <>
                  <ChevronRight className="h-3 w-3" />
                  <Link
                    to={`/assets/${asset.id}`}
                    className="hover:text-foreground font-medium text-foreground"
                  >
                    {asset.asset_reference}
                  </Link>
                </>
              )}
            </div>
            {isEditing ? (
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Work order description..."
                className="text-lg font-semibold min-h-[40px] mt-1"
              />
            ) : (
              <h1 className="text-xl font-semibold tracking-tight">
                {wo.description || "Work Order"}
              </h1>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isEditing && (
              <span className={`text-xs font-medium ${priority.class}`}>
                {wo.priority === 3 && (
                  <AlertTriangle className="h-3 w-3 inline mr-1" />
                )}
                {priority.label}
              </span>
            )}
            {canManage && !isEditing && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={startEditing}
              >
                <Pencil className="h-3 w-3 mr-1" />
                Edit
              </Button>
            )}
            {isEditing && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={cancelEditing}
                >
                  <X className="h-3 w-3 mr-1" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  className="h-7 text-xs"
                  onClick={saveEdits}
                  disabled={updateMutation.isPending}
                >
                  <Save className="h-3 w-3 mr-1" />
                  Save
                </Button>
              </>
            )}
          </div>
        </div>

        {/* ── Status Stepper ── */}
        <div className="flex items-center gap-1 px-2">
          {Object.entries(STATUS_CONFIG).map(([key, cfg], i) => {
            const isActive = statusStep >= cfg.step;
            const isCurrent = wo.status === key;
            const Icon = cfg.icon;
            return (
              <div key={key} className="flex items-center gap-1 flex-1">
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    isCurrent
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : isActive
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{cfg.label}</span>
                </div>
                {i < 3 && (
                  <div
                    className={`flex-1 h-0.5 rounded-full ${isActive && statusStep > cfg.step ? "bg-primary/30" : "bg-border"}`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* ── Summary Stats Row (with edit mode) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-lg border bg-card p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              Defects
            </div>
            <div className="flex items-end justify-between">
              <span className="text-lg font-semibold">
                {completedDefects}/{totalDefects}
              </span>
              {totalDefects > 0 && (
                <span className="text-xs text-muted-foreground">
                  {progressPct}%
                </span>
              )}
            </div>
            {totalDefects > 0 && (
              <Progress value={progressPct} className="h-1 mt-2" />
            )}
          </div>

          <div className="rounded-lg border bg-card p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <DollarSign className="h-3.5 w-3.5" />
              Cost
            </div>
            {isEditing ? (
              <Input
                type="number"
                value={editEstimatedCost}
                onChange={(e) => setEditEstimatedCost(e.target.value)}
                placeholder="0.00"
                className="h-8 text-sm mt-1"
              />
            ) : (
              <>
                <div className="text-lg font-semibold">
                  {wo.actual_cost
                    ? `£${Number(wo.actual_cost).toFixed(0)}`
                    : wo.estimated_cost
                      ? `£${Number(wo.estimated_cost).toFixed(0)}`
                      : "—"}
                </div>
                <span className="text-xs text-muted-foreground">
                  {wo.actual_cost
                    ? "Actual"
                    : wo.estimated_cost
                      ? "Estimated"
                      : "No estimate"}
                </span>
              </>
            )}
          </div>

          <div className="rounded-lg border bg-card p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Users className="h-3.5 w-3.5" />
              Assigned
            </div>
            <div className="text-sm font-medium truncate">
              {assignedProfile?.full_name ||
                assignedProfile?.email ||
                "Unassigned"}
            </div>
            <span className="text-xs text-muted-foreground truncate block">
              {assignedTeam?.name || "No team"}
            </span>
          </div>

          <div className="rounded-lg border bg-card p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              {isEditing ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Priority
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  Created
                </>
              )}
            </div>
            {isEditing ? (
              <Select value={editPriority} onValueChange={setEditPriority}>
                <SelectTrigger className="h-8 text-sm mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Low</SelectItem>
                  <SelectItem value="2">Medium</SelectItem>
                  <SelectItem value="3">High</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <>
                <div className="text-sm font-medium">
                  {format(new Date(wo.created_at), "dd MMM yyyy")}
                </div>
                <span className="text-xs text-muted-foreground">
                  {wo.verified_at
                    ? `Verified ${format(new Date(wo.verified_at), "dd MMM")}`
                    : wo.completed_at
                      ? `Done ${format(new Date(wo.completed_at), "dd MMM")}`
                      : wo.started_at
                        ? `Started ${format(new Date(wo.started_at), "dd MMM")}`
                        : "Awaiting start"}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* ── Main Content with Tabs ── */}
          <div className="lg:col-span-2 space-y-5">
            <Tabs defaultValue="job" className="w-full">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="job" className="text-xs">
                  <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
                  Job Details
                  <Badge
                    variant="outline"
                    className="ml-1.5 text-[10px] px-1.5 py-0"
                  >
                    {completedDefects}/{totalDefects}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="site_packs" className="text-xs">
                  <Package className="h-3.5 w-3.5 mr-1.5" />
                  Site Packs
                </TabsTrigger>
                <TabsTrigger value="completion" className="text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                  Completion Form
                </TabsTrigger>
              </TabsList>

              <TabsContent value="job" className="space-y-5">
                {/* Action Panel — Assign */}
                {wo.status === "created" && canManage && (
                  <Card className="border-primary/20 bg-primary/[0.02]">
                    <CardContent className="p-8 space-y-8">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <PlayCircle className="h-4 w-4 text-primary" />
                        Assign & Start Work
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Team</Label>
                          <Select
                            value={selectedTeam}
                            onValueChange={setSelectedTeam}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="Select team" />
                            </SelectTrigger>
                            <SelectContent>
                              {teams?.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                  {t.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Assign to</Label>
                          <Select
                            value={selectedUser}
                            onValueChange={setSelectedUser}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="Select person" />
                            </SelectTrigger>
                            <SelectContent>
                              {operationsUsers?.map((u: any) => (
                                <SelectItem
                                  key={u.user_id || u.id}
                                  value={u.user_id || u.id}
                                >
                                  {u.full_name || u.name || u.email}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      {(selectedUser || selectedTeam) && (
                        <div className="space-y-1.5">
                          <Label className="text-xs">Schedule</Label>
                          <div className="rounded-md border">
                            <AvailabilityCalendar
                              userIds={
                                selectedUser ? [selectedUser] : teamMemberIds
                              }
                              mode="display"
                            />
                          </div>
                        </div>
                      )}
                      {docsBlocking && (
                        <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/5 rounded-md px-3 py-2">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          {unsignedRequiredDocs.length} of {requiredDocs.length}{" "}
                          required documents need all team signatures before
                          work can start
                        </div>
                      )}
                      <Button
                        size="sm"
                        onClick={handleAssign}
                        disabled={updateMutation.isPending || docsBlocking}
                      >
                        <PlayCircle className="h-3.5 w-3.5 mr-1.5" />
                        Assign & Start
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* ── Defects List ── */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Defects
                      <Badge variant="outline" className="ml-1 font-normal">
                        {completedDefects}/{totalDefects}
                      </Badge>
                    </h2>
                    {totalDefects === 0 &&
                      (wo as any).quotation &&
                      canManage && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={async () => {
                            try {
                              await api.post(
                                `/api/work-orders/${id}/sync-defects/`,
                              );
                              toast.success("Defects synced");
                              queryClient.invalidateQueries({
                                queryKey: ["work-order-defects", id],
                              });
                            } catch (err: any) {
                              toast.error(err.message || "No items to sync");
                            }
                          }}
                        >
                          Sync from Quotation
                        </Button>
                      )}
                  </div>

                  {defectsArray && defectsArray.length > 0 ? (
                    <div className="space-y-2">
                      {defectsArray.map((defect: any) => {
                        const sevStyle =
                          SEV_STYLES[defect.severity] || SEV_STYLES.minor;
                        const isDone = defect.status === "completed";
                        return (
                          <div
                            key={defect.id}
                            className={`group flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors hover:bg-muted/50 ${isDone ? "opacity-60" : ""}`}
                            onClick={() => setSelectedDefect(defect)}
                          >
                            <div
                              className={`shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${isDone ? "bg-primary/10" : "bg-muted"}`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-4 w-4 text-primary" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium truncate">
                                  {defect.component}
                                </span>
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] px-1.5 py-0 border ${sevStyle}`}
                                >
                                  {defect.severity}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground truncate mt-0.5">
                                {defect.description}
                              </p>
                            </div>
                            <div className="shrink-0 flex items-center gap-2">
                              {defect.compliance?.regulatory_reference && (
                                <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded hidden sm:inline">
                                  {defect.compliance.regulatory_reference}
                                </span>
                              )}
                              <div className="flex gap-0.5">
                                {defect.before_photo_url && (
                                  <Camera className="h-3 w-3 text-muted-foreground" />
                                )}
                                {defect.after_photo_url && (
                                  <CheckCircle2 className="h-3 w-3 text-primary" />
                                )}
                              </div>
                              <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                      No defects recorded yet.
                    </div>
                  )}
                </div>

                {wo.completion_notes && (
                  <div className="rounded-lg border p-4">
                    <h3 className="text-xs font-medium text-muted-foreground mb-2">
                      Completion Notes
                    </h3>
                    <p className="text-sm whitespace-pre-wrap">
                      {wo.completion_notes}
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="site_packs" className="space-y-5">
                <Card>
                  <CardContent className="pt-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <FileText className="h-4 w-4" />
                      Documents
                    </div>
                    <WorkOrderDocumentsTab
                      workOrderId={id!}
                      teamMemberUserIds={woTeamMemberIds}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Package className="h-4 w-4" />
                      Materials
                    </div>
                    <WorkOrderMaterialsTab
                      workOrderId={id!}
                      defects={defectsArray || []}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="completion" className="space-y-5">
                {(wo.status === "created" || wo.status === "in_progress") &&
                  (canManage || isAssignedUser) && (
                    <Card className="border border-gray-200 shadow-sm">
                      <CardContent className="p-8 space-y-8">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h2 className="text-2xl font-semibold text-gray-900">
                              Completion Form
                            </h2>
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            className="px-8 bg-blue-500/70 text-white hover:bg-blue-500/80"
                            onClick={() =>
                              navigate(`/work-orders/${id}/details`)
                            }
                          >
                            BACK
                          </Button>
                        </div>

                        {completedDefects < totalDefects &&
                          totalDefects > 0 && (
                            <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/5 rounded-md px-3 py-2">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              Complete all defect tasks before submitting the
                              completion form
                            </div>
                          )}

                        {wo.status !== "in_progress" && (
                          <div className="text-xs text-muted-foreground">
                            Start the work order to enable submission.
                          </div>
                        )}

                        <div className="space-y-8 pt-2">
                          <div className="space-y-2">
                            <Label className="text-sm font-semibold text-gray-900">
                              First Name<span className="text-red-500">*</span>
                            </Label>
                            <Input
                              placeholder="eg.John"
                              value={completionFirstName}
                              onChange={(e) =>
                                setCompletionFirstName(e.target.value)
                              }
                              className="h-12"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-semibold text-gray-900">
                              Check- In
                            </Label>
                            <Input
                              type="datetime-local"
                              value={completionCheckIn}
                              onChange={(e) =>
                                setCompletionCheckIn(e.target.value)
                              }
                              className="h-12"
                            />
                          </div>

                          <div className="flex items-start gap-3 pt-2">
                            <Checkbox
                              checked={completionConfirmed}
                              onCheckedChange={(v) =>
                                setCompletionConfirmed(Boolean(v))
                              }
                              className="mt-1"
                            />
                            <div className="text-sm text-gray-900 font-semibold leading-relaxed">
                              I'm being the responsible person to confirm that
                              the work done in this job is accurate and up to
                              marks.
                              <span className="text-red-500"> *</span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <Label className="text-sm font-semibold text-gray-900">
                                Supervisor Signature
                                <span className="text-red-500">*</span>
                              </Label>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  completionSigCanvas.current?.clear();
                                  setHasCompletionSignature(false);
                                }}
                                aria-label="Clear signature"
                                className="h-9 w-9"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="rounded-md border border-gray-200 overflow-hidden bg-white">
                              <SignatureCanvas
                                ref={completionSigCanvas as any}
                                penColor="#111827"
                                canvasProps={{ className: "w-full h-[180px]" }}
                                onEnd={() => setHasCompletionSignature(true)}
                              />
                            </div>
                          </div>

                          <div className="flex justify-end pt-4">
                            <Button
                              type="button"
                              className="px-10 bg-red-600 hover:bg-red-700"
                              onClick={handleComplete}
                              disabled={
                                updateMutation.isPending ||
                                wo.status !== "in_progress" ||
                                (totalDefects > 0 &&
                                  completedDefects < totalDefects)
                              }
                            >
                              SUBMIT
                            </Button>
                          </div>
                        </div>

                        {/* <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Completion Notes</Label>
                          <Textarea placeholder="Work performed..." value={completionNotes} onChange={(e) => setCompletionNotes(e.target.value)} className="min-h-[80px] text-sm" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Actual Cost (£)</Label>
                          <Input type="number" placeholder="0.00" value={actualCost} onChange={(e) => setActualCost(e.target.value)} className="h-9" />
                        </div>
                      </div> */}
                      </CardContent>
                    </Card>
                  )}

                {wo.status === "completed" && canVerify && (
                  <Card className="border-status-compliant/20 bg-status-compliant/[0.02]">
                    <CardContent className="pt-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm">
                          <ShieldCheck className="h-4 w-4 text-status-compliant" />
                          <span className="font-medium">
                            Ready for verification
                          </span>
                          <span className="text-muted-foreground">
                            — Confirm work meets compliance standards
                          </span>
                        </div>
                        <Button
                          size="sm"
                          onClick={handleVerify}
                          disabled={updateMutation.isPending}
                        >
                          <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
                          Verify & Close
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {wo.completion_notes && (
                  <div className="rounded-lg border p-4">
                    <h3 className="text-xs font-medium text-muted-foreground mb-2">
                      Completion Notes
                    </h3>
                    <p className="text-sm whitespace-pre-wrap">
                      {wo.completion_notes}
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* ── Sidebar ── */}
          <div className="space-y-5">
            {building?.address && (
              <Card className="overflow-hidden">
                <div className="w-full h-40">
                  <iframe
                    className="w-full h-full border-0"
                    loading="lazy"
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(building.address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                    allowFullScreen
                  />
                </div>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {building.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {building.address}
                      </p>
                    </div>
                    <Link to={`/buildings/${building.id}`}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Details Card */}
            <Card>
              <CardContent className="p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Details
                </h3>
                <div className="space-y-2.5">
                  {building?.address && (
                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                      <span className="text-sm">{building.address}</span>
                    </div>
                  )}
                  {customer && (
                    <div className="flex items-center gap-2.5">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <Link
                        to={`/customers/${customer.id}`}
                        className="text-sm font-medium hover:text-primary"
                      >
                        {customer.name}
                      </Link>
                    </div>
                  )}
                  {building && (
                    <div className="flex items-center gap-2.5">
                      <Wrench className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <Link
                        to={`/buildings/${building.id}`}
                        className="text-sm font-medium hover:text-primary"
                      >
                        {building.name}
                      </Link>
                      {floor && (
                        <>
                          <span className="text-muted-foreground text-xs">
                            ›
                          </span>
                          <Link
                            to={`/floors/${floor.id}`}
                            className="text-sm hover:text-primary"
                          >
                            {floor.name}
                          </Link>
                        </>
                      )}
                    </div>
                  )}
                  {asset && (
                    <div className="flex items-center gap-2.5">
                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <Link
                        to={`/assets/${asset.id}`}
                        className="text-sm font-medium hover:text-primary"
                      >
                        {asset.asset_reference}
                      </Link>
                    </div>
                  )}
                  {linkedQuotation && (
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <Link
                        to={`/quotations/${linkedQuotation.id}`}
                        className="text-sm font-medium hover:text-primary"
                      >
                        {linkedQuotation.quotation_number}
                      </Link>
                      <span className="text-xs text-muted-foreground ml-auto">
                        £
                        {Number(
                          (linkedQuotation as any).total,
                        ).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {survey && (
                    <div className="flex items-center gap-2.5">
                      <ClipboardList className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <Link
                        to={`/building-survey/${survey.id}`}
                        className="text-sm font-medium hover:text-primary"
                      >
                        Survey{" "}
                        {format(new Date(survey.survey_date), "dd MMM yyyy")}
                      </Link>
                    </div>
                  )}
                  {woDocuments.length > 0 && (
                    <div className="flex items-center gap-2.5">
                      <Shield className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="text-sm">Documents</span>
                      <span
                        className={`text-xs ml-auto font-medium ${unsignedRequiredDocs.length === 0 ? "text-primary" : "text-muted-foreground"}`}
                      >
                        {requiredDocs.length - unsignedRequiredDocs.length}/
                        {requiredDocs.length} signed
                      </span>
                      {unsignedRequiredDocs.length === 0 &&
                        requiredDocs.length > 0 && (
                          <CheckCircle2 className="h-3 w-3 text-primary" />
                        )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <ApprovalFlowWidget workOrderId={id!} />

            <div className="rounded-lg border p-3">
              <h3 className="text-xs font-medium text-muted-foreground mb-3">
                Timeline
              </h3>
              <div className="space-y-3">
                {[
                  { label: "Created", time: wo.created_at, icon: Clock },
                  wo.started_at && {
                    label: "Started",
                    time: wo.started_at,
                    icon: PlayCircle,
                  },
                  wo.completed_at && {
                    label: "Completed",
                    time: wo.completed_at,
                    icon: CheckCircle2,
                  },
                  wo.verified_at && {
                    label: "Verified",
                    time: wo.verified_at,
                    icon: ShieldCheck,
                  },
                ]
                  .filter(Boolean)
                  .map((evt: any, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <evt.icon className="h-3 w-3 text-muted-foreground" />
                      </div>
                      <div className="flex-1 flex items-baseline justify-between">
                        <span className="text-xs font-medium">{evt.label}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {format(new Date(evt.time), "dd MMM HH:mm")}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Defect Detail Dialog ── */}
        {selectedDefect && (
          <DefectDetailDialog
            defect={selectedDefect}
            onClose={() => setSelectedDefect(null)}
            workOrderId={id!}
            workOrderStatus={wo.status}
            canEdit={canManage || isAssignedUser}
            floorPlanUrl={floorPlanUrl}
            floorAssets={floorAssets || []}
            floorId={floorId}
            floorName={floor?.name}
          />
        )}
      </div>
    </AppLayout>
  );
}
