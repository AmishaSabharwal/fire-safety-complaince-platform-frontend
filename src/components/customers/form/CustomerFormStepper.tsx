import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Step {
  label: string;
  description: string;
}

interface CustomerFormStepperProps {
  steps: Step[];
  currentStep: number;
  onStepClick: (step: number) => void;
}

export const CustomerFormStepper = ({ steps, currentStep, onStepClick }: CustomerFormStepperProps) => {
  return (
    <nav aria-label="Progress" className="mb-8">
      <ol className="flex items-center">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;

          return (
            <li key={step.label} className={cn("relative flex-1", index !== steps.length - 1 && "pr-4")}>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => onStepClick(index)}
                  className={cn(
                    "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors",
                    isCompleted && "border-primary bg-primary text-primary-foreground",
                    isCurrent && "border-primary bg-background text-primary",
                    !isCompleted && !isCurrent && "border-muted-foreground/30 bg-background text-muted-foreground"
                  )}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : index + 1}
                </button>
                {index !== steps.length - 1 && (
                  <div className={cn(
                    "ml-2 h-0.5 w-full",
                    isCompleted ? "bg-primary" : "bg-border"
                  )} />
                )}
              </div>
              <div className="mt-2 hidden md:block">
                <p className={cn(
                  "text-xs font-medium",
                  (isCompleted || isCurrent) ? "text-foreground" : "text-muted-foreground"
                )}>
                  {step.label}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
