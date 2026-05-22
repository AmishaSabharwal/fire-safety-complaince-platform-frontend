import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { listUsers } from "@/services/users";
import { Loader2, User } from "lucide-react";
import { AvailabilityCalendar } from "@/components/common/AvailabilityCalendar";

interface AssignSurveyorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildingName: string;
  onConfirm: (surveyorId: string, surveyDate: Date) => void;
  isLoading?: boolean;
}

export const AssignSurveyorDialog = ({
  open,
  onOpenChange,
  buildingName,
  onConfirm,
  isLoading = false,
}: AssignSurveyorDialogProps) => {
  const [selectedSurveyorId, setSelectedSurveyorId] = useState<string>("");
  const [surveyDate, setSurveyDate] = useState<Date>(new Date());

  const { data: surveyors, isLoading: loadingSurveyors } = useQuery({
    queryKey: ["surveyors"],
    queryFn: async () => {
      const users = await listUsers({ role: "surveyor" });
      return users.map((u) => ({
        user_id: u.user_id || u.id,
        full_name: u.full_name || `${u.first_name} ${u.last_name}`.trim(),
        email: u.email,
      }));
    },
  });

  const handleConfirm = () => {
    if (selectedSurveyorId && surveyDate) {
      onConfirm(selectedSurveyorId, surveyDate);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setSelectedSurveyorId("");
      setSurveyDate(new Date());
    }
    onOpenChange(newOpen);
  };

  const selectedSurveyor = surveyors?.find(
    (s) => s.user_id === selectedSurveyorId,
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-lg">
        <DialogHeader>
          <DialogTitle>Assign Surveyor</DialogTitle>
          <DialogDescription>
            Assign a surveyor and select a date for the fire door inspection at{" "}
            <span className="font-medium text-foreground">{buildingName}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Surveyor Selection */}
          <div className="space-y-2">
            <Label htmlFor="surveyor">Surveyor *</Label>
            {loadingSurveyors ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading surveyors...
              </div>
            ) : surveyors?.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                No surveyors available. Please add users with the Surveyor role
                first.
              </div>
            ) : (
              <Select
                value={selectedSurveyorId}
                onValueChange={setSelectedSurveyorId}
              >
                <SelectTrigger id="surveyor">
                  <SelectValue placeholder="Select a surveyor..." />
                </SelectTrigger>
                <SelectContent>
                  {surveyors?.map((surveyor) => (
                    <SelectItem key={surveyor.user_id} value={surveyor.user_id}>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>{surveyor.full_name || surveyor.email}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {selectedSurveyor && (
              <p className="text-xs text-muted-foreground">
                {selectedSurveyor.email}
              </p>
            )}
          </div>

          {/* Availability Calendar with date picker */}
          <div className="space-y-2">
            <Label>Survey Date *</Label>
            <div className="rounded-md border">
              <AvailabilityCalendar
                userIds={selectedSurveyorId ? [selectedSurveyorId] : []}
                selectedDate={surveyDate}
                onSelectDate={setSurveyDate}
                mode="single"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedSurveyorId || !surveyDate || isLoading}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Start Survey
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
