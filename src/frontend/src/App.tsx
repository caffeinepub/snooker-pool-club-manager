import { Toaster } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { type Page, Sidebar } from "./components/Sidebar";
import { InternetIdentityProvider } from "./hooks/useInternetIdentity";
import { AdminPage } from "./pages/AdminPage";
import { HistoryPage } from "./pages/HistoryPage";
import { LoginPage } from "./pages/LoginPage";
import { TablesPage } from "./pages/TablesPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, refetchOnWindowFocus: false },
  },
});

function AppShell() {
  const [currentPage, setCurrentPage] = useState<Page>("tables");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  function handleNavigate(page: Page) {
    setCurrentPage(page);
    setMobileSidebarOpen(false);
  }

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setSidebarCollapsed(true);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const sidebarWidth = sidebarCollapsed ? 64 : 240;

  return (
    <div
      className="min-h-screen relative overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 120% 80% at 0% 0%, oklch(0.22 0.09 155) 0%, oklch(0.12 0.05 220) 40%, oklch(0.08 0.03 260) 100%)",
      }}
    >
      {/* Layered background glows for depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 70% 30%, oklch(0.18 0.06 175 / 0.45) 0%, transparent 70%), " +
            "radial-gradient(ellipse 40% 35% at 20% 80%, oklch(0.16 0.07 260 / 0.35) 0%, transparent 65%), " +
            "radial-gradient(ellipse 50% 40% at 85% 85%, oklch(0.20 0.08 80 / 0.25) 0%, transparent 60%)",
        }}
      />
      {/* Felt-green radial glow behind main content */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-0"
        style={{
          left: "50%",
          top: "40%",
          transform: "translate(-50%, -50%)",
          width: "80vw",
          height: "60vh",
          background:
            "radial-gradient(ellipse at center, oklch(0.35 0.14 152 / 0.18) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />
      {/* Subtle noise texture overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E\")",
          backgroundRepeat: "repeat",
          backgroundSize: "128px 128px",
        }}
      />

      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && setMobileSidebarOpen(false)}
          role="button"
          tabIndex={-1}
          aria-label="Close sidebar"
        />
      )}

      <div
        className={`${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 transition-transform duration-300 relative z-10`}
      >
        <Sidebar
          currentPage={currentPage}
          onNavigate={handleNavigate}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((c) => !c)}
        />
      </div>

      <div
        className="transition-all duration-300 relative z-10"
        style={{ marginLeft: `${sidebarWidth}px` }}
      >
        {/* Mobile top bar */}
        <div
          className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 md:hidden border-b backdrop-blur-sm"
          style={{
            background: "oklch(0.11 0.015 225 / 0.85)",
            borderColor: "oklch(0.22 0.018 218)",
          }}
        >
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((o) => !o)}
            className="text-foreground"
            data-ocid="mobile.menu.button"
            aria-label="Toggle menu"
          >
            {mobileSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="font-bold text-sm text-foreground">
            CueMaster Pro
          </span>
          <div className="w-6" />
        </div>

        <main className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          {currentPage === "tables" && <TablesPage />}
          {currentPage === "history" && <HistoryPage />}
          {currentPage === "admin" && <AdminPage />}
          {currentPage === "login" && (
            <LoginPage onLoginSuccess={() => handleNavigate("admin")} />
          )}
        </main>

        <footer
          className="text-center py-4 text-xs text-muted-foreground border-t"
          style={{ borderColor: "oklch(0.22 0.018 218 / 0.5)" }}
        >
          © {new Date().getFullYear()}. Built with{" "}
          <span style={{ color: "oklch(0.62 0.22 25)" }}>♥</span> using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
            style={{ color: "oklch(0.723 0.193 142.5)" }}
          >
            caffeine.ai
          </a>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <InternetIdentityProvider>
        <AppShell />
        <Toaster richColors position="bottom-right" />
      </InternetIdentityProvider>
    </QueryClientProvider>
  );
}
