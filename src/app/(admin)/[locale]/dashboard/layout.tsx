import DashboardLayout from "@/components/layout/DashboardLayout";

export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <DashboardLayout>
      <main className="mx-auto w-full max-w-7xl p-4 pb-8 md:p-6 md:pb-10">
        {children}
      </main>
    </DashboardLayout>
  );
}
