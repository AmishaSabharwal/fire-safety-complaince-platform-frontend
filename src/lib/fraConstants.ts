export const FRA_TYPE_CHOICES = [
  { value: "general_risk_assessment", label: "General Fire Risk Assessment" },
  { value: "type_1_common_parts_only", label: "Type 1 - Common Parts Only (Non-Destructive)" },
  { value: "type_2_common_parts_only", label: "Type 2 - Common Parts Only (Destructive)" },
  { value: "type_3_common_parts_and_flats", label: "Type 3 - Common Parts and Flats (Non-Destructive)" },
  { value: "type_4_common_parts_and_flats", label: "Type 4 - Common Parts and Flats (Destructive)" },
  { value: "fire_door_assessment", label: "Fire Door Assessment" },
  { value: "compartmentation_survey", label: "Compartmentation Survey" },
  { value: "cladding_external_wall_assessment", label: "Cladding / External Wall Assessment" },
  { value: "fire_alarm_system_assessment", label: "Fire Alarm System Assessment" },
  { value: "emergency_lighting_assessment", label: "Emergency Lighting Assessment" },
  { value: "smoke_control_system_assessment", label: "Smoke Control System Assessment" },
  { value: "fire_extinguisher_assessment", label: "Fire Extinguisher Assessment" },
  { value: "sprinkler_system_assessment", label: "Sprinkler System Assessment" },
  { value: "means_of_escape_assessment", label: "Means of Escape Assessment" },
  { value: "occupancy_capacity_assessment", label: "Occupancy Capacity Assessment" },
  { value: "evacuation_plan_review", label: "Evacuation Plan Review" },
];

export const SURVEY_TYPE_CHOICES = [
  { value: "actual_survey", label: "Actual Survey" },
  { value: "desktop_audit", label: "Desktop Audit" },
  { value: "re_inspection", label: "Re-Inspection" },
  { value: "validation_survey", label: "Validation Survey" },
];

export const FRA_STATUS_CHOICES = [
  { value: "draft", label: "Draft" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "on_hold", label: "On Hold" },
];
