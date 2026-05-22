import { useEffect, useRef, useState } from "react";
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
      <div className="group relative  w-full h-[200px] sm:h-[200px] md:h-[350px] rounded-xl border border-border/80 bg-muted/50 overflow-hidden flex items-center justify-center">
        {file && previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt={label}
              className="h-full w-full object-contain rounded"
            />

            {/* REMOVE BUTTON */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="absolute right-2 top-2 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        ) : (
          <div
            onClick={() => inputRef.current?.click()}
            className="h-full border border-border/80 rounded-xl flex-1 p-4 sm:p-6 flex flex-col items-center justify-center gap-1 sm:gap-2 text-center cursor-pointer text-xs sm:text-sm text-muted-foreground px-3"
          >
            <Upload className="h-8 w-8 " />
            <div>{label}</div>
            <div className="text-xs">Supported formats: JPG, JPEG, PNG</div>
          </div>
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
