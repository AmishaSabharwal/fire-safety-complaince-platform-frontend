import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, X } from "lucide-react";

interface ImageUploadProps {
  file: File | null;
  onChange: (file: File | null) => void;
  label?: string;
  accept?: string;
}

export const ImageUpload = ({
  file,
  onChange,
  label = "Upload image",
  accept = "image/*",
}: ImageUploadProps) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div className="space-y-3 w-full">
      <div className="relative w-full h-[220px] rounded-xl border border-border/80 bg-muted/20 overflow-hidden">
        {file && previewUrl ? (
          <>
            <img src={previewUrl} alt={label} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <Upload className="h-8 w-8" />
            <div>{label}</div>
            <div className="text-xs">Supported formats: JPG,
               PNG</div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          className="h-9"
        >
          {file ? "Change image" : "Choose image"}
        </Button>
        {file && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => onChange(null)}
            className="h-9"
          >
            Remove
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          const pickedFile = event.target.files?.[0] || null;
          onChange(pickedFile);
        }}
      />
    </div>
  );
};
