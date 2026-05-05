import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { getFRA, deleteFRA } from "@/services/fra";
import { ArrowLeft, Edit, Trash2, Loader2, FileText, Target, Calendar, User, MapPin, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const FRADetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);

  const { data: fra, isLoading } = useQuery({
    queryKey: ["fra", id],
    queryFn: () => getFRA(id!),
    enabled: !!id,
  });

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await deleteFRA(id);
      toast({ title: "FRA deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["fras"] });
      navigate("/fra");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  if (!fra) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-muted-foreground">Assessment not found</p>
          <Button variant="link" onClick={() => navigate("/fra")}>
            Back to assessments
          </Button>
        </div>
      </AppLayout>
    );
  }

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed": return "default";
      case "in_progress": return "secondary";
      case "assigned": return "outline";
      case "on_hold": return "destructive";
      default: return "secondary";
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/fra")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">{fra.job_number}</h1>
                <Badge variant={getStatusVariant(fra.status)} className="capitalize">
                  {fra.status.replace('_', ' ')}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground mt-1">
                <p>{fra.customer_name} • {fra.building_name}</p>
                {fra.surveyor_name && (
                  <>
                    <span className="mx-1">•</span>
                    <div className="flex items-center gap-1 bg-primary/5 text-primary px-2 py-0.5 rounded text-xs font-medium border border-primary/20">
                      <User className="h-3 w-3" />
                      {fra.surveyor_name}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!fra.surveyor && (
              <Button variant="outline" onClick={() => navigate(`/fra/${id}/edit?step=4`)}>
                <User className="mr-2 h-4 w-4" />
                Assign Surveyor
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate(`/fra/${id}/edit`)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="icon" className="text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Assessment</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete this FRA and all surveyor assignments. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    {deleting ? "Deleting..." : "Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">General Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type</span>
                <span className="font-medium">{fra.fra_type.replace(/_/g, ' ')}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Timeline & Location</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4 mt-0.5" />
                <span>{fra.site_address || fra.building_name}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>Due: {fra.due_date ? new Date(fra.due_date).toLocaleDateString() : "Not set"}</span>
              </div>
              {fra.survey_date && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Survey: {new Date(fra.survey_date).toLocaleDateString()}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Overall Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-bold">{fra.progress_percentage}%</span>
                  <span className="text-xs text-muted-foreground">
                    {fra.assets_scope?.filter((a: any) => a.status === 'completed').length} of {fra.assets_scope?.length} assets
                  </span>
                </div>
                <Progress value={fra.progress_percentage} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="scope">
          <TabsList>
            <TabsTrigger value="scope">
              <Target className="mr-2 h-4 w-4" />
              Asset Scope
            </TabsTrigger>
            <TabsTrigger value="details">
              <FileText className="mr-2 h-4 w-4" />
              Details
            </TabsTrigger>
            <TabsTrigger value="documents">
              <FileText className="mr-2 h-4 w-4" />
              Documents ({fra.documents?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="scope" className="mt-4">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Asset Reference</TableHead>
                      <TableHead>Surveyor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Survey Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fra.assets_scope?.map((asset: any) => (
                      <TableRow key={asset.id}>
                        <TableCell className="font-medium">
                          {asset.asset_details?.asset_reference || "Asset"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <User className="h-3 w-3 text-muted-foreground" />
                            {asset.surveyor_name || (
                              <Button
                                variant="link"
                                className="h-auto p-0 text-primary text-xs font-normal"
                                onClick={() => navigate(`/fra/${id}/edit?step=3`)}
                              >
                                Assign
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {asset.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {fra.survey_date ? new Date(fra.survey_date).toLocaleDateString() : (asset.due_date ? new Date(asset.due_date).toLocaleDateString() : "—")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="details" className="mt-4">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">{fra.description}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Action Required</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">{fra.action_required}</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="documents" className="mt-4">
            <Card>
              <CardContent className="pt-6">
                {(fra.documents?.length || 0) === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No documents uploaded.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                    {fra.documents.map((doc: any, index: number) => (
                      <a
                        key={index}
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted transition-colors group"
                      >
                        <div className="bg-primary/10 p-2 rounded group-hover:bg-primary/20">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{doc.filename}</p>
                          <p className="text-[10px] text-muted-foreground">Click to view/download</p>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
};

export default FRADetail;
