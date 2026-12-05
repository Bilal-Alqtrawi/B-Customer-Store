import { StoreAdminPage } from "@/features/store/StoreAdminPage";

export const metadata = { title: "Store · Settings" };

export default function StoreSettingsPage() {
  return <StoreAdminPage view="settings" />;
}
