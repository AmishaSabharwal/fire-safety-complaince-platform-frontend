import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type ImagePreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl?: string | null;
  title?: string | null;
  alt?: string;
  imageClassName?: string;
};

export function ImagePreviewDialog({
  open,
  onOpenChange,
  imageUrl,
  title,
  alt,
  imageClassName,
}: ImagePreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-8">
        <DialogHeader>
          <DialogTitle>{title || "Image Preview"}</DialogTitle>
        </DialogHeader>

        {imageUrl && (
          <div className="flex items-center justify-center">
            <img
              src={imageUrl}
              alt={alt || title || "Preview"}
              className={cn(
                "h-[500px] w-[500px] rounded-md border object-cover",
                imageClassName,
              )}
              draggable={false}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
