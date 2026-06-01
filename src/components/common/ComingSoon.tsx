import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const ComingSoon = ({
  title,
  description,
  cta,
  onCta,
}: {
  title: string;
  description?: string;
  cta?: string;
  onCta?: () => void;
}) => {
  return (
    <div className="flex justify-center py-12">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            This module is wired into navigation and will be built next.
          </p>
          {cta && (
            <Button variant="secondary" onClick={onCta}>
              {cta}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
