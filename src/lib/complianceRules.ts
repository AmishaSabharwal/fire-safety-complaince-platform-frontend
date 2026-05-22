import { differenceInDays, addMonths, parseISO } from "date-fns";
import {
  type GapTolerances,
  type ComplianceProfile,
} from "./complianceProfiles";

export interface GapMeasurements {
  gap_head_mm: number | null;
  gap_left_mm: number | null;
  gap_right_mm: number | null;
  gap_bottom_mm: number | null;
}

export interface ComplianceViolation {
  field: string;
  label: string;
  measured: number;
  limit: number;
  unit: string;
  severity: "warning" | "critical";
}

export interface ComplianceResult {
  compliant: boolean;
  violations: ComplianceViolation[];
  warnings: string[];
}

/** Evaluate gap measurements against country-specific tolerances */
export function evaluateGapCompliance(
  gaps: GapMeasurements,
  tolerances: GapTolerances,
): ComplianceResult {
  const violations: ComplianceViolation[] = [];

  const checks: {
    field: keyof GapMeasurements;
    label: string;
    limit: number;
  }[] = [
    { field: "gap_head_mm", label: "Head gap", limit: tolerances.head_mm },
    { field: "gap_left_mm", label: "Left jamb gap", limit: tolerances.jamb_mm },
    {
      field: "gap_right_mm",
      label: "Right jamb gap",
      limit: tolerances.jamb_mm,
    },
    {
      field: "gap_bottom_mm",
      label: "Threshold gap",
      limit: tolerances.threshold_mm,
    },
  ];

  for (const check of checks) {
    const value = gaps[check.field];
    if (value != null && value > check.limit) {
      violations.push({
        field: check.field,
        label: check.label,
        measured: value,
        limit: check.limit,
        unit: "mm",
        severity: value > check.limit * 1.5 ? "critical" : "warning",
      });
    }
  }

  return {
    compliant: violations.length === 0,
    violations,
    warnings: violations.map(
      (v) => `${v.label}: ${v.measured}mm exceeds ${v.limit}mm limit`,
    ),
  };
}

/** Evaluate whether an asset is overdue for inspection */
export function evaluateInspectionDue(
  lastInspectionDate: string | null,
  intervalMonths: number,
  graceDays: number = 30,
): { overdue: boolean; daysOverdue: number; nextDueDate: string | null } {
  if (!lastInspectionDate) {
    return { overdue: true, daysOverdue: 0, nextDueDate: null };
  }

  const lastDate = parseISO(lastInspectionDate);
  const nextDue = addMonths(lastDate, intervalMonths);
  const today = new Date();
  const daysOver = differenceInDays(today, nextDue);

  return {
    overdue: daysOver > graceDays,
    daysOverdue: Math.max(0, daysOver),
    nextDueDate: nextDue.toISOString().split("T")[0],
  };
}

/** Get overall compliance status for an asset given active profiles */
export function getAssetComplianceStatus(
  asset: {
    asset_type: string;
    last_service_date: string | null;
  },
  gaps: GapMeasurements | null,
  profile: ComplianceProfile,
): ComplianceResult {
  const violations: ComplianceViolation[] = [];
  const warnings: string[] = [];

  // Check gap compliance
  if (gaps && profile.compliance_rules.auto_flag_gaps) {
    const tolerances =
      profile.gap_tolerances[asset.asset_type] ||
      profile.gap_tolerances.fire_door;
    if (tolerances) {
      const gapResult = evaluateGapCompliance(gaps, tolerances);
      violations.push(...gapResult.violations);
      warnings.push(...gapResult.warnings);
    }
  }

  // Check inspection due
  if (profile.compliance_rules.auto_flag_overdue) {
    const freq = profile.inspection_frequencies.find(
      (f) => f.asset_type === asset.asset_type,
    );
    if (freq) {
      const dueResult = evaluateInspectionDue(
        asset.last_service_date,
        freq.interval_months,
        profile.compliance_rules.overdue_grace_days,
      );
      if (dueResult.overdue) {
        warnings.push(
          `Inspection overdue by ${dueResult.daysOverdue} days (required every ${freq.label})`,
        );
      }
    }
  }

  return {
    compliant: violations.length === 0 && warnings.length === 0,
    violations,
    warnings,
  };
}
