import { Suspense, type ReactNode } from "react";
import { AmbientBackdrop } from "@/components/layout/AmbientBackdrop";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopHeader } from "@/components/layout/TopHeader";
import { PractitionerProvider } from "@/components/providers/PractitionerProvider";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <PractitionerProvider>
      <div className="relative min-h-screen text-slate-900">
        <AmbientBackdrop />
        <Suspense
          fallback={
            <aside
              aria-hidden="true"
              className="fixed inset-y-0 left-0 z-30 hidden w-[72px] border-r border-white/65 bg-[#E6F4F0]/45 backdrop-blur-xl md:block"
            />
          }
        >
          <Sidebar />
        </Suspense>
        <div className="flex min-h-screen flex-col pb-20 md:pb-8 md:pl-[72px]">
          <TopHeader />
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-4">
            {children}
          </main>
        </div>
      </div>
    </PractitionerProvider>
  );
}
