export type ProductivityModuleKey = "events" | "members";

export interface SavedModuleView {
  id: string;
  moduleKey: ProductivityModuleKey;
  label: string;
  href: string;
  createdAt: string;
  updatedAt: string;
  isDefault: boolean;
}
