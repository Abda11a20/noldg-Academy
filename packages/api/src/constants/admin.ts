export const ACADEMIC_SYSTEMS = [
  "general",
  "languages",
  "azhar",
  "egyptian_bacc",
  "american_diploma",
] as const;
export const ACADEMIC_STAGES = ["prep", "secondary"] as const;
export const ACADEMIC_GRADES = [1, 2, 3] as const;
export const SECONDARY_ONLY_SYSTEMS = ["american_diploma", "egyptian_bacc"] as const;
export const SECONDARY_STAGE = "secondary";
export const ADMIN_REASON_MIN_LENGTH = 10;
export const ADMIN_LIST_PAGE_SIZES = [10, 20, 50] as const;
