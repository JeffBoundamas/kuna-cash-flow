import { ReactNode, useState, useRef, useCallback } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import BottomNav from "./BottomNav";
import DesktopSidebar from "./DesktopSidebar";
import QuickAddModal from "@/components/transactions/QuickAddModal";
import InstallPrompt from "@/components/pwa/InstallPrompt";
import PushNotificationBanner from "@/components/pwa/PushNotificationBanner";
import NotificationBell from "@/components/notifications/NotificationBell";
import { useAppBootstrap } from "@/hooks/use-app-bootstrap";
import { useTransactionsRealtime } from "@/hooks/use-transactions";
import { useOfflineQueue } from "@/hooks/use-offline-queue";
import TransferSheet from "@/components/accounts/TransferSheet";
import { QuickAddContext, type QuickAddKind } from "@/contexts/QuickAddContext";
import { useSkin } from "@/lib/skins";
import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: ReactNode;
}

const PULL_THRESHOLD = 80;

const AppLayout = ({ children }: AppLayoutProps) => {
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickAddType, setQuickAddType] = useState<"expense" | "income" | undefined>();
  const [showTransfer, setShowTransfer] = useState(false);
  const skin = useSkin();
  const quickAdd = useCallback((kind?: QuickAddKind) => {
    if (kind === "transfer") return setShowTransfer(true);
    setQuickAddType(kind);
    setShowQuickAdd(true);
  }, []);
  const location = useLocation();
  useAppBootstrap();
  useOfflineQueue();
  useTransactionsRealtime();

  const queryClient = useQueryClient();

  // Pull-to-refresh state
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartY = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isPulling = useRef(false);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const scrollTop = scrollRef.current?.scrollTop ?? 0;
    if (scrollTop <= 0 && !isRefreshing) {
      touchStartY.current = e.touches[0].clientY;
      isPulling.current = true;
    }
  }, [isRefreshing]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isPulling.current || isRefreshing) return;
    const scrollTop = scrollRef.current?.scrollTop ?? 0;
    if (scrollTop > 0) {
      isPulling.current = false;
      setPullDistance(0);
      return;
    }
    const dy = e.touches[0].clientY - touchStartY.current;
    if (dy > 0) {
      setPullDistance(Math.min(dy * 0.4, 120));
    }
  }, [isRefreshing]);

  const handleTouchEnd = useCallback(async () => {
    if (!isPulling.current) return;
    isPulling.current = false;

    if (pullDistance >= PULL_THRESHOLD) {
      setIsRefreshing(true);
      setPullDistance(PULL_THRESHOLD * 0.5);
      await queryClient.invalidateQueries();
      await new Promise(r => setTimeout(r, 600));
      setIsRefreshing(false);
    }
    setPullDistance(0);
  }, [pullDistance, queryClient]);

  return (
    <QuickAddContext.Provider value={quickAdd}>
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <DesktopSidebar />

      {/* Main content wrapper - offset for sidebar on desktop */}
      <div className="lg:pl-60">
        {/* Top notification bar */}
        <div className={cn("sticky top-0 z-30 pt-[env(safe-area-inset-top)]", skin === "bleu" ? "bg-hero text-hero-foreground lg:bg-background lg:text-foreground" : "bg-background")}>
          <div className="mx-auto flex max-w-lg items-center justify-between px-5 py-1.5 md:max-w-2xl lg:max-w-6xl lg:justify-end xl:max-w-7xl">
            <div className="flex items-center gap-2 lg:hidden">
              <img src="/logo.png" alt="" className={cn("h-8 w-8", skin === "bleu" && "rounded-lg bg-white p-0.5")} />
              <span className="font-display text-xl font-semibold">{BRAND_NAME}</span>
            </div>
            <div className="-mr-2.5"><NotificationBell /></div>
          </div>
        </div>

        <main
          ref={scrollRef}
          className="mx-auto max-w-lg md:max-w-2xl lg:max-w-6xl xl:max-w-7xl pb-24 lg:pb-8 overflow-y-auto overflow-x-hidden"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Pull-to-refresh indicator */}
          <div
            className="flex items-center justify-center overflow-hidden transition-all lg:hidden"
            style={{ height: pullDistance > 0 || isRefreshing ? `${Math.max(pullDistance, isRefreshing ? 40 : 0)}px` : "0px" }}
          >
            <RefreshCw
              className={cn(
                "h-5 w-5 text-primary transition-transform",
                isRefreshing && "animate-spin",
                pullDistance >= PULL_THRESHOLD && !isRefreshing && "text-primary"
              )}
              style={{
                transform: isRefreshing ? undefined : `rotate(${pullDistance * 3}deg)`,
                opacity: Math.min(pullDistance / PULL_THRESHOLD, 1),
              }}
            />
          </div>

          {children}
        </main>

        {/* Bouton d'ajout sur ordinateur ; sur téléphone il est dans la barre du bas */}
        {location.pathname !== "/portfolio" && (
          <button
            onClick={() => quickAdd()}
            className="fixed bottom-8 right-8 z-40 hidden h-14 w-14 place-items-center rounded-full bg-action text-action-foreground transition-transform active:scale-95 lg:grid"
            aria-label="Noter une opération"
          >
            <Plus className="h-7 w-7" />
          </button>
        )}

        <QuickAddModal open={showQuickAdd} onOpenChange={setShowQuickAdd} initialType={quickAddType} />
        <TransferSheet open={showTransfer} onOpenChange={setShowTransfer} />
        <InstallPrompt />
        <PushNotificationBanner />
        <BottomNav onAdd={() => quickAdd()} />
      </div>
    </div>
    </QuickAddContext.Provider>
  );
};

export default AppLayout;
