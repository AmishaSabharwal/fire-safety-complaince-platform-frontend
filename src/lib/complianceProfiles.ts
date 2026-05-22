export interface GapTolerances {
  head_mm: number;
  jamb_mm: number;
  threshold_mm: number;
}

export interface InspectionFrequency {
  asset_type: string;
  interval_months: number;
  label: string;
}

export interface ComplianceStandard {
  code: string;
  name: string;
  description: string;
  asset_types: string[];
}

export interface ComplianceProfile {
  country_code: string;
  country_name: string;
  flag: string;
  standards: ComplianceStandard[];
  gap_tolerances: {
    fire_door: GapTolerances;
    [key: string]: GapTolerances;
  };
  inspection_frequencies: InspectionFrequency[];
  compliance_rules: {
    overdue_grace_days: number;
    auto_flag_gaps: boolean;
    auto_flag_overdue: boolean;
  };
  report_config: {
    terminology: {
      door_label: string;
      compliance_authority: string;
      report_title: string;
    };
    regulatory_references: string[];
  };
  checklist_codes: string[];
}

export const COMPLIANCE_PROFILES: ComplianceProfile[] = [
  {
    country_code: "GB",
    country_name: "United Kingdom",
    flag: "🇬🇧",
    standards: [
      {
        code: "BS 8214",
        name: "BS 8214",
        description: "Timber fire door sets — Code of practice",
        asset_types: ["fire_door"],
      },
      {
        code: "BS 9999",
        name: "BS 9999",
        description:
          "Fire safety in the design, management and use of buildings",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
      {
        code: "BS 476",
        name: "BS 476",
        description: "Fire tests on building materials and structures",
        asset_types: ["fire_door"],
      },
      {
        code: "RRO 2005",
        name: "Regulatory Reform (Fire Safety) Order 2005",
        description: "UK fire safety legislation for non-domestic premises",
        asset_types: [
          "fire_door",
          "fire_damper",
          "fire_shutter",
          "smoke_vent",
          "aov",
        ],
      },
      {
        code: "BS 7273-4",
        name: "BS 7273-4",
        description: "Actuation of release mechanisms for doors and shutters",
        asset_types: ["fire_shutter", "fire_curtain", "smoke_vent", "aov"],
      },
      {
        code: "BSA 2022",
        name: "Building Safety Act 2022",
        description: "UK higher-risk buildings safety legislation",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 3, jamb_mm: 3, threshold_mm: 8 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 6, label: "6-monthly" },
      { asset_type: "fire_damper", interval_months: 12, label: "Annual" },
      { asset_type: "fire_shutter", interval_months: 6, label: "6-monthly" },
      { asset_type: "fire_curtain", interval_months: 6, label: "6-monthly" },
      { asset_type: "smoke_vent", interval_months: 12, label: "Annual" },
      { asset_type: "aov", interval_months: 12, label: "Annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 30,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Door",
        compliance_authority: "Responsible Person",
        report_title: "Fire Safety Inspection Report",
      },
      regulatory_references: [
        "Regulatory Reform (Fire Safety) Order 2005",
        "BS 8214:2016",
        "BS 9999:2017",
        "Building Safety Act 2022",
      ],
    },
    checklist_codes: ["bs_8214", "fire_shutter"],
  },
  {
    country_code: "AU",
    country_name: "Australia",
    flag: "🇦🇺",
    standards: [
      {
        code: "AS 1851",
        name: "AS 1851",
        description: "Routine service of fire protection systems and equipment",
        asset_types: [
          "fire_door",
          "fire_damper",
          "fire_shutter",
          "fire_curtain",
          "smoke_vent",
          "aov",
        ],
      },
      {
        code: "NCC/BCA",
        name: "National Construction Code / BCA",
        description: "Building Code of Australia fire safety requirements",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
      {
        code: "AS 1905.1",
        name: "AS 1905.1",
        description:
          "Components for the protection of openings in fire-resistant walls",
        asset_types: ["fire_door"],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 3, jamb_mm: 3, threshold_mm: 10 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 6, label: "6-monthly" },
      { asset_type: "fire_damper", interval_months: 12, label: "Annual" },
      { asset_type: "fire_shutter", interval_months: 6, label: "6-monthly" },
      { asset_type: "fire_curtain", interval_months: 6, label: "6-monthly" },
      { asset_type: "smoke_vent", interval_months: 12, label: "Annual" },
      { asset_type: "aov", interval_months: 12, label: "Annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 30,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Door",
        compliance_authority: "Building Owner",
        report_title: "Essential Safety Measures Report",
      },
      regulatory_references: [
        "AS 1851-2012",
        "NCC 2022 Volume One",
        "AS 1905.1-2015",
      ],
    },
    checklist_codes: [
      "as_1851_door",
      "as_1851_damper",
      "as_1851_shutter",
      "as_1851_vent",
    ],
  },
  {
    country_code: "US",
    country_name: "United States",
    flag: "🇺🇸",
    standards: [
      {
        code: "NFPA 80",
        name: "NFPA 80",
        description: "Standard for Fire Doors and Other Opening Protectives",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
      {
        code: "NFPA 105",
        name: "NFPA 105",
        description:
          "Standard for Smoke Door Assemblies and Other Opening Protectives",
        asset_types: ["fire_door"],
      },
      {
        code: "IBC/IFC",
        name: "IBC / IFC",
        description: "International Building Code and International Fire Code",
        asset_types: ["fire_door", "fire_damper", "fire_shutter", "smoke_vent"],
      },
      {
        code: "NFPA 72",
        name: "NFPA 72",
        description: "National Fire Alarm and Signaling Code",
        asset_types: ["smoke_vent", "aov"],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 3.2, jamb_mm: 3.2, threshold_mm: 19 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 12, label: "Annual" },
      {
        asset_type: "fire_damper",
        interval_months: 48,
        label: "4-year (then 6-year in hospitals)",
      },
      { asset_type: "fire_shutter", interval_months: 12, label: "Annual" },
      { asset_type: "smoke_vent", interval_months: 6, label: "Semi-annual" },
      { asset_type: "aov", interval_months: 6, label: "Semi-annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 30,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Door Assembly",
        compliance_authority: "Building Owner / AHJ",
        report_title: "Fire Door Inspection Report",
      },
      regulatory_references: [
        "NFPA 80 (2022)",
        "NFPA 105 (2022)",
        "IBC 2021 §716",
        "IFC 2021 §703",
      ],
    },
    checklist_codes: ["nfpa_80", "nfpa_80_damper"],
  },
  {
    country_code: "EU",
    country_name: "European Union",
    flag: "🇪🇺",
    standards: [
      {
        code: "EN 16034",
        name: "EN 16034",
        description:
          "Pedestrian doorsets, industrial/commercial/garage doors and windows — Product standard, performance characteristics",
        asset_types: ["fire_door"],
      },
      {
        code: "EN 1634-1",
        name: "EN 1634-1",
        description:
          "Fire resistance and smoke control tests for door and shutter assemblies",
        asset_types: ["fire_door", "fire_shutter"],
      },
      {
        code: "EN 13501-2",
        name: "EN 13501-2",
        description:
          "Fire classification of construction products — Classification using data from fire resistance tests",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 4, jamb_mm: 4, threshold_mm: 8 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 12, label: "Annual" },
      { asset_type: "fire_damper", interval_months: 12, label: "Annual" },
      { asset_type: "fire_shutter", interval_months: 12, label: "Annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 30,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Door",
        compliance_authority: "Building Operator",
        report_title: "Fire Safety Inspection Report",
      },
      regulatory_references: [
        "EN 16034:2014",
        "EN 1634-1:2014",
        "EN 13501-2:2016",
      ],
    },
    checklist_codes: ["en_16034_door"],
  },
  {
    country_code: "CA",
    country_name: "Canada",
    flag: "🇨🇦",
    standards: [
      {
        code: "NBC",
        name: "National Building Code of Canada",
        description: "Canadian fire safety building requirements",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
      {
        code: "CAN/ULC-S104",
        name: "CAN/ULC-S104",
        description: "Standard method of fire tests of door assemblies",
        asset_types: ["fire_door"],
      },
      {
        code: "NFPA 80",
        name: "NFPA 80 (adopted)",
        description: "NFPA 80 as adopted in Canadian jurisdictions",
        asset_types: ["fire_door", "fire_damper"],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 3.2, jamb_mm: 3.2, threshold_mm: 19 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 12, label: "Annual" },
      { asset_type: "fire_damper", interval_months: 12, label: "Annual" },
      { asset_type: "fire_shutter", interval_months: 12, label: "Annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 30,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Door Assembly",
        compliance_authority: "Building Owner",
        report_title: "Fire Protection Inspection Report",
      },
      regulatory_references: ["NBC 2020", "CAN/ULC-S104", "NFPA 80 (adopted)"],
    },
    checklist_codes: ["nfpa_80", "nfpa_80_damper"],
  },
  {
    country_code: "AE",
    country_name: "UAE / Middle East",
    flag: "🇦🇪",
    standards: [
      {
        code: "UAE FLS",
        name: "UAE Fire & Life Safety Code",
        description: "UAE Civil Defence fire and life safety code of practice",
        asset_types: ["fire_door", "fire_damper", "fire_shutter", "smoke_vent"],
      },
      {
        code: "CD Reqs",
        name: "Civil Defence Requirements",
        description:
          "Emirate-specific civil defence requirements and approvals",
        asset_types: [
          "fire_door",
          "fire_damper",
          "fire_shutter",
          "smoke_vent",
          "aov",
        ],
      },
      {
        code: "NFPA",
        name: "NFPA (adopted)",
        description: "NFPA standards as adopted in UAE jurisdictions",
        asset_types: ["fire_door", "fire_damper"],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 3.2, jamb_mm: 3.2, threshold_mm: 10 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 12, label: "Annual" },
      { asset_type: "fire_damper", interval_months: 12, label: "Annual" },
      { asset_type: "fire_shutter", interval_months: 12, label: "Annual" },
      { asset_type: "smoke_vent", interval_months: 12, label: "Annual" },
      { asset_type: "aov", interval_months: 12, label: "Annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 14,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Door",
        compliance_authority: "Building Owner / Civil Defence",
        report_title: "Fire & Life Safety Inspection Report",
      },
      regulatory_references: [
        "UAE Fire & Life Safety Code 2018",
        "NFPA 80 (adopted)",
        "Civil Defence Regulations",
      ],
    },
    checklist_codes: ["nfpa_80", "nfpa_80_damper"],
  },
  {
    country_code: "IN",
    country_name: "India",
    flag: "🇮🇳",
    standards: [
      {
        code: "NBC 2016",
        name: "National Building Code of India 2016 Part 4",
        description: "Fire and life safety requirements for buildings",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
      {
        code: "IS 3614",
        name: "IS 3614",
        description: "Specification for fire check doors",
        asset_types: ["fire_door"],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 3, jamb_mm: 3, threshold_mm: 10 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 12, label: "Annual" },
      { asset_type: "fire_damper", interval_months: 12, label: "Annual" },
      { asset_type: "fire_shutter", interval_months: 12, label: "Annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 30,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Check Door",
        compliance_authority: "Fire Officer / Building Owner",
        report_title: "Fire Safety Audit Report",
      },
      regulatory_references: ["NBC 2016 Part 4", "IS 3614:1992"],
    },
    checklist_codes: ["is_3614_door"],
  },
  {
    country_code: "SG",
    country_name: "Singapore",
    flag: "🇸🇬",
    standards: [
      {
        code: "SS 332",
        name: "SS 332",
        description:
          "Singapore Standard — Code of practice for fire precautions in buildings",
        asset_types: ["fire_door", "fire_damper", "fire_shutter"],
      },
      {
        code: "FSA",
        name: "Fire Safety Act",
        description: "Singapore Fire Safety Act and subsidiary legislation",
        asset_types: ["fire_door", "fire_damper", "fire_shutter", "smoke_vent"],
      },
      {
        code: "SCDF",
        name: "SCDF Regulations",
        description: "Singapore Civil Defence Force fire safety requirements",
        asset_types: [
          "fire_door",
          "fire_damper",
          "fire_shutter",
          "smoke_vent",
          "aov",
        ],
      },
    ],
    gap_tolerances: {
      fire_door: { head_mm: 3, jamb_mm: 3, threshold_mm: 10 },
    },
    inspection_frequencies: [
      { asset_type: "fire_door", interval_months: 12, label: "Annual" },
      { asset_type: "fire_damper", interval_months: 12, label: "Annual" },
      { asset_type: "fire_shutter", interval_months: 12, label: "Annual" },
      { asset_type: "smoke_vent", interval_months: 12, label: "Annual" },
      { asset_type: "aov", interval_months: 12, label: "Annual" },
    ],
    compliance_rules: {
      overdue_grace_days: 30,
      auto_flag_gaps: true,
      auto_flag_overdue: true,
    },
    report_config: {
      terminology: {
        door_label: "Fire Door",
        compliance_authority: "Qualified Person / Building Owner",
        report_title: "Fire Safety Inspection Report",
      },
      regulatory_references: [
        "SS 332:2018",
        "Fire Safety Act (Cap. 109A)",
        "Fire Safety (Building Fire Safety) Regulations",
      ],
    },
    checklist_codes: ["ss_332_door"],
  },
];

export function getComplianceProfile(
  countryCode: string,
): ComplianceProfile | undefined {
  return COMPLIANCE_PROFILES.find((p) => p.country_code === countryCode);
}

export function getGapTolerances(
  countryCode: string,
  assetType: string,
): GapTolerances | undefined {
  const profile = getComplianceProfile(countryCode);
  if (!profile) return undefined;
  return profile.gap_tolerances[assetType] || profile.gap_tolerances.fire_door;
}

export function getInspectionFrequency(
  countryCode: string,
  assetType: string,
): InspectionFrequency | undefined {
  const profile = getComplianceProfile(countryCode);
  if (!profile) return undefined;
  return profile.inspection_frequencies.find((f) => f.asset_type === assetType);
}
