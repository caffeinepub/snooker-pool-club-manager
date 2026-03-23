import {
  ChevronRight,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { motion } from "motion/react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useIsAdmin } from "../hooks/useQueries";

export type Page = "tables" | "history" | "admin" | "login";

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  collapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  { id: "tables" as Page, label: "Tables", icon: LayoutDashboard },
  { id: "history" as Page, label: "History", icon: History },
  { id: "admin" as Page, label: "Admin", icon: ShieldCheck },
];

export function Sidebar({
  currentPage,
  onNavigate,
  collapsed,
  onToggle,
}: SidebarProps) {
  const { identity, clear } = useInternetIdentity();
  const { data: isAdmin } = useIsAdmin();

  return (
    <aside
      className="fixed left-0 top-0 h-screen flex flex-col z-40 transition-all duration-300"
      style={{
        width: collapsed ? 64 : 240,
        background: "oklch(0.11 0.015 225)",
        borderRight: "1px solid oklch(0.22 0.018 218)",
      }}
    >
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 py-5 min-h-[68px] border-b border-border">
        <div
          className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center"
          style={{
            background: "oklch(0.723 0.193 142.5 / 0.2)",
            border: "1.5px solid oklch(0.723 0.193 142.5)",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 20 20"
            fill="none"
            role="img"
            aria-label="CueMaster Pro logo"
          >
            <title>CueMaster Pro</title>
            <circle
              cx="10"
              cy="10"
              r="8"
              stroke="oklch(0.723 0.193 142.5)"
              strokeWidth="1.5"
              fill="none"
            />
            <circle cx="10" cy="10" r="3" fill="oklch(0.723 0.193 142.5)" />
            <line
              x1="10"
              y1="2"
              x2="10"
              y2="18"
              stroke="oklch(0.723 0.193 142.5 / 0.5)"
              strokeWidth="1"
            />
            <line
              x1="2"
              y1="10"
              x2="18"
              y2="10"
              stroke="oklch(0.723 0.193 142.5 / 0.5)"
              strokeWidth="1"
            />
          </svg>
        </div>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="font-bold text-sm text-foreground leading-tight">
              CueMaster
            </div>
            <div
              className="text-[10px] font-medium"
              style={{ color: "oklch(0.723 0.193 142.5)" }}
            >
              Pro
            </div>
          </motion.div>
        )}
        <button
          type="button"
          onClick={onToggle}
          className="ml-auto text-muted-foreground hover:text-foreground transition-colors"
          data-ocid="sidebar.toggle"
          aria-label="Toggle sidebar"
        >
          <ChevronRight
            size={14}
            className="transition-transform duration-300"
            style={{ transform: collapsed ? "rotate(0deg)" : "rotate(180deg)" }}
          />
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => onNavigate(item.id)}
              data-ocid={`sidebar.${item.id}.link`}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "sidebar-nav-active text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && isActive && (
                <div
                  className="ml-auto w-1.5 h-1.5 rounded-full"
                  style={{ background: "oklch(0.723 0.193 142.5)" }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="p-3 border-t border-border space-y-2">
        {identity ? (
          <>
            {!collapsed && (
              <div className="px-2 py-1.5">
                <div className="text-xs text-muted-foreground truncate">
                  {isAdmin ? (
                    <span style={{ color: "oklch(0.723 0.193 142.5)" }}>
                      ● Admin
                    </span>
                  ) : (
                    "● Logged in"
                  )}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={clear}
              data-ocid="sidebar.logout.button"
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
            >
              <LogOut size={16} className="flex-shrink-0" />
              {!collapsed && <span>Log out</span>}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate("login")}
            data-ocid="sidebar.login.link"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
          >
            <LogIn size={16} className="flex-shrink-0" />
            {!collapsed && <span>Admin Login</span>}
          </button>
        )}
        <button
          type="button"
          data-ocid="sidebar.settings.button"
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
        >
          <Settings size={16} className="flex-shrink-0" />
          {!collapsed && <span>Settings</span>}
        </button>
      </div>
    </aside>
  );
}
