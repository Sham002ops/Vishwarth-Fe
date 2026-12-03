"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  CalendarDays,
  Home,
  UserCircle,
  Users,
} from "lucide-react";
import { cn } from "@/app/lib/utils";
import { VishwarthLogo } from "@/components/ui/VishwarthLogo";

interface NavItem {
  label: string;
  href: string;
  icon: typeof Home;
  matchPath: (pathname: string) => boolean;
}

const MAIN_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/",
    icon: Home,
    matchPath: (pathname) => pathname === "/",
  },
  {
    label: "Patients",
    href: "/patients",
    icon: Users,
    matchPath: (pathname) => pathname.startsWith("/patients"),
  },
  {
    label: "Appointments",
    href: "/appointments",
    icon: CalendarCheck,
    matchPath: (pathname) => pathname.startsWith("/appointments"),
  },
  {
    label: "Schedule",
    href: "/schedule",
    icon: CalendarDays,
    matchPath: (pathname) => pathname.startsWith("/schedule"),
  },
  {
    label: "Practitioner Profile",
    href: "/profile",
    icon: UserCircle,
    matchPath: (pathname) => pathname.startsWith("/profile"),
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop Slim Vertical Icon Rail */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col items-center justify-between border-r border-slate-300/80 bg-[#E6F4F0]/70 py-5 backdrop-blur-xl md:flex"
      >
        <div className="flex flex-col items-center gap-7">
          <Link
            href="/"
            aria-label="VISHWARTH Home"
            className="flex h-11 w-11 items-center justify-center rounded-2xl transition-transform hover:scale-105"
          >
            <VishwarthLogo className="h-10 w-10 shadow-xs rounded-xl" />
          </Link>

          <nav className="flex flex-col items-center gap-2.5">
            {MAIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchPath(pathname);

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl transition-colors",
                    isActive
                      ? "bg-[#0F6B54] text-white shadow-sm"
                      : "text-[#1E4D40]/75 hover:bg-white/70 hover:text-[#0F6B54]"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-300/80 bg-[#E6F4F0]/80 px-2 py-2 backdrop-blur-xl md:hidden"
      >
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchPath(pathname);

          return (
            <Link
              key={item.label}
              href={item.href}
              aria-label={item.label}
              className={cn(
                "flex h-10 w-12 items-center justify-center rounded-xl transition-colors",
                isActive
                  ? "bg-[#0F6B54] text-white shadow-xs"
                  : "text-[#1E4D40]/75 hover:bg-white/70"
              )}
            >
              <Icon className="h-5 w-5" />
            </Link>
          );
        })}
      </nav>
    </>
  );
}
