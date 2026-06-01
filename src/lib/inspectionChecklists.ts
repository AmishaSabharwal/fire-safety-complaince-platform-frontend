export interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  regulatoryRef?: string;
  type: "pass_fail" | "condition" | "text" | "number";
}

export interface ChecklistDefinition {
  code: string;
  name: string;
  description: string;
  assetTypes: string[];
  country?: string; // ISO 3166-1 code (e.g. "GB", "US", "AU") or undefined for universal
  items: ChecklistItem[];
}

export const STANDARD_CHECKLISTS: ChecklistDefinition[] = [
  {
    code: "nfpa_80",
    name: "NFPA 80 — Annual Fire Door Inspection",
    description:
      "13-point inspection required by NFPA 80 Standard for Fire Doors and Other Opening Protectives",
    assetTypes: ["fire_door"],
    country: "US",
    items: [
      {
        id: "nfpa80_1",
        label: "Labels visible and legible",
        description:
          "Fire door, frame, and hardware labels/markings are present, attached, and legible",
        regulatoryRef: "NFPA 80 §5.2.1",
        type: "pass_fail",
      },
      {
        id: "nfpa80_2",
        label: "No open holes or breaks in surfaces",
        description:
          "No open holes, breaks, or penetrations exist in either the door or frame",
        regulatoryRef: "NFPA 80 §5.2.2",
        type: "pass_fail",
      },
      {
        id: "nfpa80_3",
        label: "Glazing and vision light frames intact",
        description:
          "Glazing and vision light frames are intact and securely fastened",
        regulatoryRef: "NFPA 80 §5.2.3",
        type: "pass_fail",
      },
      {
        id: "nfpa80_4",
        label: "Door, frame, hinges, hardware aligned and secured",
        description:
          "The door, frame, hinges, and all hardware are in place, secured, and aligned properly",
        regulatoryRef: "NFPA 80 §5.2.4",
        type: "pass_fail",
      },
      {
        id: "nfpa80_5",
        label: "No parts missing or broken",
        description: "No missing or broken parts exist on the assembly",
        regulatoryRef: "NFPA 80 §5.2.5",
        type: "pass_fail",
      },
      {
        id: "nfpa80_6",
        label: "Door clearances within limits",
        description:
          "Clearances at door edges do not exceed manufacturer's listed maximums (typically ⅛″ at head/jambs, ¾″ at bottom)",
        regulatoryRef: "NFPA 80 §5.2.6",
        type: "pass_fail",
      },
      {
        id: "nfpa80_7",
        label: "Self-closing device operational",
        description:
          "The self-closing device is operational and fully closes and latches the door from any open position",
        regulatoryRef: "NFPA 80 §5.2.7",
        type: "pass_fail",
      },
      {
        id: "nfpa80_8",
        label: "Coordinator operational (double doors)",
        description:
          "If provided, the coordinator is operational and allows doors to close in proper sequence",
        regulatoryRef: "NFPA 80 §5.2.8",
        type: "pass_fail",
      },
      {
        id: "nfpa80_9",
        label: "Latching hardware operational",
        description:
          "The latching hardware operates and secures the door when fully closed",
        regulatoryRef: "NFPA 80 §5.2.9",
        type: "pass_fail",
      },
      {
        id: "nfpa80_10",
        label: "Auxiliary hardware does not interfere",
        description:
          "Auxiliary hardware (kick plates, closers, etc.) does not interfere with operation",
        regulatoryRef: "NFPA 80 §5.2.10",
        type: "pass_fail",
      },
      {
        id: "nfpa80_11",
        label: "No field modifications that void label",
        description:
          "No field modifications have been made that would void the door's fire rating label",
        regulatoryRef: "NFPA 80 §5.2.11",
        type: "pass_fail",
      },
      {
        id: "nfpa80_12",
        label: "Gasketing and edge seals present and intact",
        description:
          "Gasketing and edge seals, where required, are inspected and found intact",
        regulatoryRef: "NFPA 80 §5.2.12",
        type: "pass_fail",
      },
      {
        id: "nfpa80_13",
        label: "Signage ≤5% of door face area",
        description:
          "Meeting stile on pairs is not covered with signage exceeding 5% of the door face area",
        regulatoryRef: "NFPA 80 §5.2.13",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "bs_8214",
    name: "BS 8214 — UK Fire Door Maintenance",
    description: "Inspection and maintenance of timber fire doors per BS 8214",
    assetTypes: ["fire_door"],
    country: "GB",
    items: [
      {
        id: "bs8214_1",
        label: "Intumescent strips condition",
        description:
          "Intumescent strips are present, continuous, and undamaged around the door edge or frame rebate",
        regulatoryRef: "BS 8214 §7.2",
        type: "pass_fail",
      },
      {
        id: "bs8214_2",
        label: "Threshold seal condition",
        description:
          "Cold smoke seal / threshold seal is present and in good condition where required",
        regulatoryRef: "BS 8214 §7.3",
        type: "pass_fail",
      },
      {
        id: "bs8214_3",
        label: '"Fire Door Keep Shut" signage',
        description:
          'Appropriate fire door signage is displayed ("Fire Door Keep Shut" or "Fire Door Keep Locked")',
        regulatoryRef: "BS 8214 §7.4 / BS 5499",
        type: "pass_fail",
      },
      {
        id: "bs8214_4",
        label: "Lock/latch engagement test",
        description:
          "Lock or latch engages fully into the strike plate with smooth operation",
        regulatoryRef: "BS 8214 §7.5",
        type: "pass_fail",
      },
      {
        id: "bs8214_5",
        label: "Closer speed and force",
        description:
          "Door closer operates at correct speed and with appropriate closing force",
        regulatoryRef: "BS 8214 §7.6",
        type: "pass_fail",
      },
      {
        id: "bs8214_6",
        label: "Frame fixings secure",
        description:
          "Frame is securely fixed to the surrounding structure with no looseness",
        regulatoryRef: "BS 8214 §7.7",
        type: "pass_fail",
      },
      {
        id: "bs8214_7",
        label: "Glazing beads secure",
        description:
          "Where glazed, glazing beads are secure and of fire-rated specification",
        regulatoryRef: "BS 8214 §7.8",
        type: "pass_fail",
      },
      {
        id: "bs8214_8",
        label: "Certification label present",
        description:
          "Third-party certification label (e.g. BWF-CERTIFIRE) is present and legible on the door edge",
        regulatoryRef: "BS 8214 §7.1",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "nfpa_80_damper",
    name: "NFPA 80 Ch.19 — Fire Damper Inspection",
    description:
      "Periodic inspection and testing of fire dampers per NFPA 80 Chapter 19",
    assetTypes: ["fire_damper"],
    country: "US",
    items: [
      {
        id: "damper_1",
        label: "Damper blade condition",
        description:
          "Blades are free of damage, corrosion, and debris; move freely through full travel",
        regulatoryRef: "NFPA 80 §19.4.1",
        type: "pass_fail",
      },
      {
        id: "damper_2",
        label: "Fusible link intact",
        description:
          "Fusible link is present, properly installed, and of correct temperature rating",
        regulatoryRef: "NFPA 80 §19.4.2",
        type: "pass_fail",
      },
      {
        id: "damper_3",
        label: "No airflow obstructions",
        description:
          "No debris, insulation, or other obstructions impede damper closure",
        regulatoryRef: "NFPA 80 §19.4.3",
        type: "pass_fail",
      },
      {
        id: "damper_4",
        label: "Actuator / motor test",
        description:
          "Motorized actuator (if present) operates correctly on signal and resets properly",
        regulatoryRef: "NFPA 80 §19.4.4",
        type: "pass_fail",
      },
      {
        id: "damper_5",
        label: "Access door present and labelled",
        description:
          "Access door to the damper is present, operable, and properly labelled",
        regulatoryRef: "NFPA 80 §19.3",
        type: "pass_fail",
      },
      {
        id: "damper_6",
        label: "Damper label legible",
        description:
          "Manufacturer's label on the damper is present and legible",
        regulatoryRef: "NFPA 80 §19.2",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "fire_shutter",
    name: "Fire Shutter Inspection",
    description:
      "Periodic inspection of fire-rated roller shutters and curtains",
    assetTypes: ["fire_shutter"],
    country: "GB",
    items: [
      {
        id: "shutter_1",
        label: "Guide rails condition",
        description:
          "Guide rails are straight, securely fixed, and free of obstruction or damage",
        regulatoryRef: "BS EN 16034",
        type: "pass_fail",
      },
      {
        id: "shutter_2",
        label: "Curtain alignment and condition",
        description:
          "Curtain/slats are properly aligned, undamaged, and sit correctly in guides",
        regulatoryRef: "BS EN 16034",
        type: "pass_fail",
      },
      {
        id: "shutter_3",
        label: "Motor operation test",
        description:
          "Motorised operation raises and lowers the shutter smoothly to full travel",
        regulatoryRef: "BS 7273-4",
        type: "pass_fail",
      },
      {
        id: "shutter_4",
        label: "Gravity fail-safe drop test",
        description:
          "Shutter closes fully under gravity when released (fail-safe operation confirmed)",
        regulatoryRef: "BS 7273-4",
        type: "pass_fail",
      },
      {
        id: "shutter_5",
        label: "Manual release mechanism",
        description:
          "Manual release mechanism is accessible, clearly marked, and operational",
        regulatoryRef: "BS 7273-4",
        type: "pass_fail",
      },
      {
        id: "shutter_6",
        label: "Limit switches and sensors",
        description:
          "Limit switches, safety sensors, and alarm connections function correctly",
        regulatoryRef: "BS 7273-4",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "generic",
    name: "General Asset Inspection",
    description:
      "Basic inspection checklist for fire safety assets without a specific standard",
    assetTypes: ["__default__"],
    items: [
      {
        id: "generic_1",
        label: "Visual condition assessment",
        description:
          "Asset is visually in good condition with no obvious damage or deterioration",
        type: "pass_fail",
      },
      {
        id: "generic_2",
        label: "Operational test",
        description: "Asset operates as intended when tested",
        type: "pass_fail",
      },
      {
        id: "generic_3",
        label: "Labelling and marking",
        description:
          "All required labels, markings, and signage are present and legible",
        type: "pass_fail",
      },
      {
        id: "generic_4",
        label: "Access and clearance",
        description:
          "Asset is accessible and surrounding area is clear of obstructions",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "as_1851_door",
    name: "AS 1851 — Fire Door Inspection (Table 13.2)",
    description:
      "Routine service inspection of fire doors per Australian Standard AS 1851",
    assetTypes: ["fire_door"],
    country: "AU",
    items: [
      {
        id: "as1851d_1",
        label: "Door leaf condition and alignment",
        description:
          "Door leaf is in good condition, free of damage, and correctly aligned within the frame",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_2",
        label: "Frame and fixings secure",
        description:
          "Door frame is securely fixed to the surrounding structure with no looseness or damage",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_3",
        label: "Self-closing device operational",
        description:
          "Self-closing device closes the door fully from any open position without assistance",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_4",
        label: "Latching mechanism functional",
        description:
          "Latch engages fully into the strike plate and holds the door securely closed",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_5",
        label: "Glazing intact (where fitted)",
        description:
          "Fire-rated glazing is intact, undamaged, and securely held in fire-rated beads",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_6",
        label: "Intumescent seals / smoke seals condition",
        description:
          "Intumescent and smoke seals are present, continuous, and in serviceable condition",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_7",
        label: "Signage present",
        description:
          '"Fire Door — Do Not Obstruct" or equivalent signage is displayed and legible',
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_8",
        label: "Clearances within limits",
        description:
          "Clearances do not exceed 3mm at head and jambs, and 10mm at threshold",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_9",
        label: "Hinges condition and count",
        description:
          "Hinges are secure, correctly aligned, and match the required number per door specification",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_10",
        label: "Hold-open devices linked to fire alarm",
        description:
          "If fitted, hold-open devices release on fire alarm signal and allow door to close fully",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
      {
        id: "as1851d_11",
        label: "No unauthorised modifications",
        description:
          "No unauthorised modifications, additions, or penetrations have been made to the door assembly",
        regulatoryRef: "AS 1851 Table 13.2",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "as_1851_damper",
    name: "AS 1851 — Fire Damper Inspection (Table 14.2)",
    description:
      "Routine service inspection of fire dampers per Australian Standard AS 1851",
    assetTypes: ["fire_damper"],
    country: "AU",
    items: [
      {
        id: "as1851dm_1",
        label: "Damper blade operation and full closure",
        description:
          "Damper blades operate freely and close fully without obstruction",
        regulatoryRef: "AS 1851 Table 14.2",
        type: "pass_fail",
      },
      {
        id: "as1851dm_2",
        label: "Fusible link condition and rating",
        description:
          "Fusible link is present, undamaged, and of the correct temperature rating",
        regulatoryRef: "AS 1851 Table 14.2",
        type: "pass_fail",
      },
      {
        id: "as1851dm_3",
        label: "Access panel present and labelled",
        description:
          "Access panel to the damper is present, functional, and clearly labelled",
        regulatoryRef: "AS 1851 Table 14.2",
        type: "pass_fail",
      },
      {
        id: "as1851dm_4",
        label: "No obstructions to blade travel",
        description:
          "No debris, insulation, or other material obstructs the damper blade travel",
        regulatoryRef: "AS 1851 Table 14.2",
        type: "pass_fail",
      },
      {
        id: "as1851dm_5",
        label: "Actuator / motor operation (if motorised)",
        description:
          "Motorised actuator operates correctly on signal and resets to the open position",
        regulatoryRef: "AS 1851 Table 14.2",
        type: "pass_fail",
      },
      {
        id: "as1851dm_6",
        label: "Ductwork seal at penetration",
        description:
          "Fire-rated seal between the damper sleeve and the fire-rated barrier is intact",
        regulatoryRef: "AS 1851 Table 14.2",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "as_1851_shutter",
    name: "AS 1851 — Fire Shutter / Curtain Inspection (Table 15.2)",
    description:
      "Routine service inspection of fire shutters and curtains per Australian Standard AS 1851",
    assetTypes: ["fire_shutter", "fire_curtain"],
    country: "AU",
    items: [
      {
        id: "as1851s_1",
        label: "Guide channel condition",
        description:
          "Guide channels are straight, securely fixed, and free of damage or obstruction",
        regulatoryRef: "AS 1851 Table 15.2",
        type: "pass_fail",
      },
      {
        id: "as1851s_2",
        label: "Curtain / shutter alignment",
        description:
          "Curtain or shutter sits correctly within the guide channels with no misalignment",
        regulatoryRef: "AS 1851 Table 15.2",
        type: "pass_fail",
      },
      {
        id: "as1851s_3",
        label: "Motor operation and travel",
        description:
          "Motor raises and lowers the shutter/curtain smoothly through full travel",
        regulatoryRef: "AS 1851 Table 15.2",
        type: "pass_fail",
      },
      {
        id: "as1851s_4",
        label: "Gravity fail-safe descent",
        description:
          "Shutter/curtain descends fully under gravity when power is removed (fail-safe confirmed)",
        regulatoryRef: "AS 1851 Table 15.2",
        type: "pass_fail",
      },
      {
        id: "as1851s_5",
        label: "Manual release operational",
        description:
          "Manual release mechanism is accessible, clearly marked, and functions correctly",
        regulatoryRef: "AS 1851 Table 15.2",
        type: "pass_fail",
      },
      {
        id: "as1851s_6",
        label: "Interface with fire detection system",
        description:
          "Shutter/curtain responds correctly to signals from the fire detection and alarm system",
        regulatoryRef: "AS 1851 Table 15.2",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "as_1851_vent",
    name: "AS 1851 — Smoke Vent / AOV Inspection (Table 5.2)",
    description:
      "Routine service inspection of smoke vents and automatic opening vents per Australian Standard AS 1851",
    assetTypes: ["smoke_vent", "aov"],
    country: "AU",
    items: [
      {
        id: "as1851v_1",
        label: "Vent opens fully on signal",
        description:
          "Vent achieves full open position when activated by the fire detection system",
        regulatoryRef: "AS 1851 Table 5.2",
        type: "pass_fail",
      },
      {
        id: "as1851v_2",
        label: "Automatic and manual activation",
        description:
          "Both automatic (fire alarm) and manual (break-glass / switch) activation methods function correctly",
        regulatoryRef: "AS 1851 Table 5.2",
        type: "pass_fail",
      },
      {
        id: "as1851v_3",
        label: "Weather seals and flashing condition",
        description:
          "Weather seals and roof/wall flashings around the vent are intact and watertight",
        regulatoryRef: "AS 1851 Table 5.2",
        type: "pass_fail",
      },
      {
        id: "as1851v_4",
        label: "Linkage to fire detection",
        description:
          "Interface wiring and connections to the fire indicator panel are secure and functional",
        regulatoryRef: "AS 1851 Table 5.2",
        type: "pass_fail",
      },
      {
        id: "as1851v_5",
        label: "Reset function operational",
        description:
          "Vent closes and resets correctly after activation, ready for the next event",
        regulatoryRef: "AS 1851 Table 5.2",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "en_16034_door",
    name: "EN 16034 — EU Fire Door Inspection",
    description: "Inspection of fire doorsets per European Standard EN 16034",
    assetTypes: ["fire_door"],
    country: "EU",
    items: [
      {
        id: "en16034_1",
        label: "CE/UKCA marking present",
        description:
          "Product marking and Declaration of Performance documentation available",
        regulatoryRef: "EN 16034 §7",
        type: "pass_fail",
      },
      {
        id: "en16034_2",
        label: "Self-closing device operational",
        description: "Door closes fully and latches from any open position",
        regulatoryRef: "EN 16034 §5.2",
        type: "pass_fail",
      },
      {
        id: "en16034_3",
        label: "Seals and gaskets intact",
        description: "Intumescent and smoke seals are continuous and undamaged",
        regulatoryRef: "EN 16034 §5.3",
        type: "pass_fail",
      },
      {
        id: "en16034_4",
        label: "Glazing integrity",
        description:
          "Fire-rated glazing is intact with no cracks or delamination",
        regulatoryRef: "EN 1634-1",
        type: "pass_fail",
      },
      {
        id: "en16034_5",
        label: "Hardware and hinges secure",
        description:
          "All hardware is original specification, secure, and operational",
        regulatoryRef: "EN 16034 §5.4",
        type: "pass_fail",
      },
      {
        id: "en16034_6",
        label: "Gap clearances within limits",
        description:
          "Clearances do not exceed 4mm at head/jambs, 8mm at threshold",
        regulatoryRef: "EN 16034 §5.5",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "is_3614_door",
    name: "IS 3614 — India Fire Check Door Inspection",
    description: "Inspection of fire check doors per Indian Standard IS 3614",
    assetTypes: ["fire_door"],
    country: "IN",
    items: [
      {
        id: "is3614_1",
        label: "Door leaf condition",
        description:
          "Door leaf is free of warping, damage, and maintains fire rating integrity",
        regulatoryRef: "IS 3614 §5",
        type: "pass_fail",
      },
      {
        id: "is3614_2",
        label: "Frame and fixings",
        description:
          "Frame is securely fixed and fire-stopped at wall junction",
        regulatoryRef: "IS 3614 §5",
        type: "pass_fail",
      },
      {
        id: "is3614_3",
        label: "Self-closing device",
        description:
          "Self-closing device returns door to fully closed and latched position",
        regulatoryRef: "NBC Part 4",
        type: "pass_fail",
      },
      {
        id: "is3614_4",
        label: "Intumescent protection",
        description:
          "Intumescent strips are present and in serviceable condition",
        regulatoryRef: "IS 3614 §5",
        type: "pass_fail",
      },
      {
        id: "is3614_5",
        label: "Signage",
        description: "Fire door signage is present and legible",
        regulatoryRef: "NBC Part 4",
        type: "pass_fail",
      },
    ],
  },
  {
    code: "ss_332_door",
    name: "SS 332 — Singapore Fire Door Inspection",
    description: "Inspection of fire doors per Singapore Standard SS 332",
    assetTypes: ["fire_door"],
    country: "SG",
    items: [
      {
        id: "ss332_1",
        label: "Door leaf and frame condition",
        description:
          "Door and frame are in good condition with no damage affecting fire performance",
        regulatoryRef: "SS 332 §9",
        type: "pass_fail",
      },
      {
        id: "ss332_2",
        label: "Self-closing device operational",
        description: "Door closes fully and latches from any position",
        regulatoryRef: "SS 332 §9",
        type: "pass_fail",
      },
      {
        id: "ss332_3",
        label: "Fire-rated hardware intact",
        description:
          "All hardware matches fire-rated specification and is functional",
        regulatoryRef: "SS 332 §9",
        type: "pass_fail",
      },
      {
        id: "ss332_4",
        label: "Seals condition",
        description: "Intumescent and smoke seals are present and undamaged",
        regulatoryRef: "SS 332 §9",
        type: "pass_fail",
      },
      {
        id: "ss332_5",
        label: "Clearances within limits",
        description:
          "Gap clearances do not exceed 3mm at head/jambs, 10mm at threshold",
        regulatoryRef: "SS 332 §9",
        type: "pass_fail",
      },
      {
        id: "ss332_6",
        label: "Signage displayed",
        description: "Appropriate fire door signage is displayed and legible",
        regulatoryRef: "Fire Safety Act",
        type: "pass_fail",
      },
    ],
  },
];

/** Get all standard checklists applicable to a given asset type */
export function getChecklistsForAssetType(
  assetType: string,
): ChecklistDefinition[] {
  const specific = STANDARD_CHECKLISTS.filter((c) =>
    c.assetTypes.includes(assetType),
  );
  if (specific.length > 0) return specific;
  // Fallback to generic
  return STANDARD_CHECKLISTS.filter((c) =>
    c.assetTypes.includes("__default__"),
  );
}

/** Get a single checklist by code */
export function getChecklistByCode(
  code: string,
): ChecklistDefinition | undefined {
  return STANDARD_CHECKLISTS.find((c) => c.code === code);
}

/** Get all unique asset types that have checklists */
export function getChecklistAssetTypes(): {
  assetType: string;
  label: string;
}[] {
  return [
    { assetType: "fire_door", label: "Fire Door" },
    { assetType: "fire_damper", label: "Fire Damper" },
    { assetType: "fire_shutter", label: "Fire Shutter" },
    { assetType: "fire_curtain", label: "Fire Curtain" },
    { assetType: "smoke_vent", label: "Smoke Vent" },
    { assetType: "aov", label: "Automatic Opening Vent (AOV)" },
  ];
}
