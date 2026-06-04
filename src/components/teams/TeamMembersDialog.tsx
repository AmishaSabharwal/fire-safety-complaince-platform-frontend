import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TeamMembersPanel } from "@/components/teams/TeamMembersPanel";

type TeamLike = {
  id: string;
  name: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: TeamLike | null;
  readOnly: boolean;
};

export function TeamMembersDialog({
  open,
  onOpenChange,
  team,
  readOnly,
}: Props) {
  if (!team) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-3xl rounded-xl">
        <DialogHeader>
          <DialogTitle>Add Team Members — {team.name}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[75vh] overflow-y-auto">
          <TeamMembersPanel teamId={team.id} readOnly={readOnly} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
