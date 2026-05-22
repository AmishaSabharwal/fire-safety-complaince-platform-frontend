import {
  DoorOpen,
  Flame,
  PanelTop,
  Wind,
  RectangleVertical,
  Droplets,
  Lightbulb,
  Package,
  CloudOff,
} from "lucide-react";

export const ASSET_TYPE_CONFIG: Record<
  string,
  {
    label: string;
    icon: any;
    hasFireRating: boolean;
    hasDoorSurveyFields: boolean;
  }
> = {
  fire_door: {
    label: "Fire Door",
    icon: DoorOpen,
    hasFireRating: true,
    hasDoorSurveyFields: true,
  },
  fire_damper: {
    label: "Fire Damper",
    icon: Flame,
    hasFireRating: true,
    hasDoorSurveyFields: false,
  },
  fire_shutter: {
    label: "Fire Shutter",
    icon: PanelTop,
    hasFireRating: true,
    hasDoorSurveyFields: false,
  },
  aov: {
    label: "AOV",
    icon: Wind,
    hasFireRating: false,
    hasDoorSurveyFields: false,
  },
  fire_curtain: {
    label: "Fire Curtain",
    icon: RectangleVertical,
    hasFireRating: true,
    hasDoorSurveyFields: false,
  },
  smoke_vent: {
    label: "Smoke Vent",
    icon: CloudOff,
    hasFireRating: false,
    hasDoorSurveyFields: false,
  },
  dry_riser: {
    label: "Dry Riser",
    icon: Droplets,
    hasFireRating: false,
    hasDoorSurveyFields: false,
  },
  emergency_lighting: {
    label: "Emergency Lighting",
    icon: Lightbulb,
    hasFireRating: false,
    hasDoorSurveyFields: false,
  },
  other: {
    label: "Other",
    icon: Package,
    hasFireRating: false,
    hasDoorSurveyFields: false,
  },
};

export const getAssetTypeLabel = (type: string) =>
  ASSET_TYPE_CONFIG[type]?.label || type.replace(/_/g, " ");

export const getAssetTypeIcon = (type: string) =>
  ASSET_TYPE_CONFIG[type]?.icon || Package;
