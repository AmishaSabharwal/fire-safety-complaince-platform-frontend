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

export const CustomerFormStepper = ({
  steps,
  currentStep,
  onStepClick,
}: CustomerFormStepperProps) => {
  return (
    <nav aria-label="Progress" className="mb-8 flex justify-center">
      <ol className="relative flex w-full max-w-md items-center px-4">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isLeftConnectorActive = index <= currentStep;

          return (
            <li
              key={step.label}
              className="relative flex flex-1 flex-col items-center"
            >
              {index !== 0 && (
                <div
                  aria-hidden="true"
                  className={cn(
                    "absolute left-0 right-[calc(50%+16px)] top-4 h-0.5",
                    isLeftConnectorActive ? "bg-primary" : "bg-border",
                  )}
                />
              )}
              {index !== steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={cn(
                    "absolute left-[calc(50%+16px)] right-0 top-4 h-0.5",
                    isCompleted ? "bg-primary" : "bg-border",
                  )}
                />
              )}
              <button
                type="button"
                onClick={() => onStepClick(index)}
                className={cn(
                  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors",
                  isCompleted &&
                    "border-primary bg-primary text-primary-foreground",
                  isCurrent && "border-primary bg-background text-primary",
                  !isCompleted &&
                    !isCurrent &&
                    "border-muted-foreground/30 bg-background text-muted-foreground",
                )}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : index + 1}
              </button>
              <div className="mt-2 hidden md:block">
                <p
                  className={cn(
                    "text-xs font-medium",
                    isCompleted || isCurrent
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                >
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
