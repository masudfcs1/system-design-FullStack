"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Award,
  BookOpen,
  Boxes,
  ChevronDown,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Terminal,
  Users,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { Button, cn } from "@/components/ui/primitives";

const NAV_LINKS = [
  { href: "/learn", label: "Learn" },
  { href: "/studio", label: "HLD Studio" },
  { href: "/lld", label: "LLD Studio" },
  { href: "/incidents", label: "Incident Lab" },
  { href: "/problems", label: "Challenges" },
  { href: "/courses", label: "Courses" },
  { href: "/interview", label: "Interview" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/pricing", label: "Pricing" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightMode, setLightMode] = useState(false);

  const toggleTheme = () => {
    const html = document.documentElement;
    if (html.classList.contains("light")) {
      html.classList.remove("light");
      html.classList.add("dark");
      setLightMode(false);
    } else {
      html.classList.remove("dark");
      html.classList.add("light");
      setLightMode(true);
    }
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    router.push("/");
  };

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const isInstructor =
    user?.role === "INSTRUCTOR" || isAdmin;

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#050811]/80 backdrop-blur-xl supports-[backdrop-filter]:bg-[#050811]/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 text-white shadow-lg shadow-indigo-950/60 ring-1 ring-white/15 group-hover:scale-[1.03] transition-transform">
              <Cpu className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="text-[15px] font-bold tracking-tight text-white">
                SystemForge
              </span>
              <span className="block text-[9.5px] font-semibold uppercase tracking-[0.18em] text-indigo-400">
                Engineering Academy
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname?.startsWith(link.href + "/"));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all",
                    active
                      ? "bg-indigo-500/15 text-indigo-200 border border-indigo-500/30 shadow-sm"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleTheme}
            title="Toggle dark/light mode"
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            {lightMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/25 text-indigo-300 font-semibold">
                  {(user.name || user.email)[0].toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {user.name || user.email}
                </span>
                <span className="hidden md:inline rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-indigo-300">
                  {user.role}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div
                  onMouseLeave={() => setMenuOpen(false)}
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-800 bg-[#0d1424] p-1.5 shadow-2xl"
                >
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    <LayoutDashboard className="h-4 w-4 text-indigo-400" />
                    Dashboard
                  </Link>
                  <Link
                    href="/community"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    <Users className="h-4 w-4 text-sky-400" />
                    Community & Discussions
                  </Link>
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    <Award className="h-4 w-4 text-amber-400" />
                    Profile & Settings
                  </Link>
                  {isInstructor && (
                    <Link
                      href="/instructor"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                    >
                      <BookOpen className="h-4 w-4 text-emerald-400" />
                      Instructor Studio
                    </Link>
                  )}
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                    >
                      <Shield className="h-4 w-4 text-rose-400" />
                      Admin Console
                    </Link>
                  )}
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Log In
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">
                  Sign Up
                </Button>
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden rounded-lg border border-slate-800 p-2 text-slate-300"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#070b14] px-4 py-3 space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/community"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Community
          </Link>
        </div>
      )}
    </header>
  );
}
