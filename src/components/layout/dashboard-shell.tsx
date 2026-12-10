"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  BookOpen,
  FileCheck2,
  ClipboardCheck,
  Users,
  MessageSquareText,
  Share2,
  Settings,
  UserCheck,
  Briefcase,
  Shield,
  LogOut,
  ChevronDown,
  Menu,
  X,
  ExternalLink,
  GraduationCap,
} from "lucide-react";
import { clsx } from "clsx";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, STATUS_LABELS } from "@/lib/constants";

export interface DashboardUserInfo {
  id: string;
  name: string;
  email: string;
  username: string;
  role: "STUDENT" | "REVIEWER" | "HR" | "ADMIN";
  status: "ACTIVE" | "PENDING" | "RESTRICTED" | "BLOCKED";
  reviewerUnlocked: boolean;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const studentNav: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/skills", label: "My Skills", icon: BookOpen },
  { href: "/dashboard/evidence", label: "Evidence", icon: FileCheck2 },
  { href: "/dashboard/test", label: "3C Test", icon: ClipboardCheck },
  { href: "/dashboard/pools", label: "Student Pools", icon: Users },
  { href: "/dashboard/reviews", label: "Reviews Received", icon: MessageSquareText },
  { href: "/dashboard/privacy", label: "Privacy & Sharing", icon: Share2 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const reviewerNav: NavItem[] = [
  { href: "/reviewer", label: "Reviewer Workspace", icon: UserCheck },
];

const hrNav: NavItem[] = [
  { href: "/hr", label: "Candidate Search", icon: Briefcase },
  { href: "/hr/shortlist", label: "Shortlist & Notes", icon: FileCheck2 },
];

const adminNav: NavItem[] = [
  { href: "/admin", label: "Platform Overview", icon: Shield },
  { href: "/admin/users", label: "Users & Evidence", icon: Users },
  { href: "/admin/inboxes", label: "Inboxes", icon: MessageSquareText },
  { href: "/admin/questions", label: "3C Question Bank", icon: ClipboardCheck },
  { href: "/admin/audit", label: "Audit Log", icon: FileCheck2 },
];

export function DashboardShell({
  user,
  title,
  subtitle,
  children,
}: {
  user: DashboardUserInfo;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const primarySections: { heading: string; items: NavItem[] }[] = [];

  if (user.role === "STUDENT" || user.role === "REVIEWER") {
    primarySections.push({ heading: "Student Portal", items: studentNav });
    if (user.reviewerUnlocked || user.role === "REVIEWER") {
      primarySections.push({ heading: "Reviewer Mode", items: reviewerNav });
    }
  } else if (user.role === "HR") {
    primarySections.push({ heading: "Recruiter Portal", items: hrNav });
  } else if (user.role === "ADMIN") {
    primarySections.push({ heading: "Administration", items: adminNav });
    primarySections.push({ heading: "Reviewer Mode", items: reviewerNav });
  }

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex h-16 items-center justify-between px-5 border-b border-navy-700">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded border border-white/25 bg-navy-800">
            <GraduationCap className="h-4 w-4 text-white" strokeWidth={1.5} />
          </span>
          <div>
            <span className="block font-serif text-sm font-bold leading-none">KILS</span>
            <span className="block text-[10px] text-white/70 mt-0.5">Innovate | Build | Scale</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded p-1 text-white/80 hover:bg-navy-800"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Dashboard navigation">
        {primarySections.map((section) => (
          <div key={section.heading}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-white/60 mb-2">
              {section.heading}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard" ||
                  item.href === "/admin" ||
                  item.href === "/hr" ||
                  item.href === "/reviewer"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={clsx(
                        "flex items-center gap-3 rounded px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-teal text-white"
                          : "text-white/80 hover:bg-navy-800 hover:text-white"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-navy-700 p-4 text-xs text-white/70 space-y-2">
        {(user.role === "STUDENT" || user.role === "REVIEWER") && (
          <Link
            href={`/${user.username}`}
            className="flex items-center justify-between rounded border border-white/20 px-3 py-2 text-white hover:bg-navy-800 transition-colors"
          >
            <span>Public Dashboard</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        )}
        <Link href="/contact" className="block px-1 hover:text-white">
          Contact Us
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-navy-700">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded border border-line p-2 text-ink hover:bg-canvas"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-xl font-bold text-navy truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-muted truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user.status === "RESTRICTED" && (
              <Badge variant="warning">Account Restricted</Badge>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink hover:bg-canvas"
                >
                  <span className="hidden sm:inline max-w-[140px] truncate">{user.name}</span>
                  <Badge variant="navy">{ROLE_LABELS[user.role] || user.role}</Badge>
                  <ChevronDown className="h-4 w-4 text-muted" strokeWidth={1.5} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="px-3 py-2 text-xs text-muted border-b border-line">
                  <p className="font-semibold text-ink truncate">{user.name}</p>
                  <p className="truncate">@{user.username}</p>
                  <p className="mt-1">Status: {STATUS_LABELS[user.status] || user.status}</p>
                </div>
                {(user.role === "STUDENT" || user.role === "REVIEWER") && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href={`/${user.username}`}>View Public Dashboard</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/settings">Account Settings</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="text-danger focus:text-danger"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {user.status === "RESTRICTED" && (
            <div
              role="status"
              className="mb-6 rounded border border-warning/40 bg-warning-light px-4 py-3 text-sm text-ink"
            >
              <strong className="text-warning font-semibold">Account Restricted:</strong> You can
              view your learning records, but posting reviews, joining Student Pools, and appearing
              in HR search are disabled.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
