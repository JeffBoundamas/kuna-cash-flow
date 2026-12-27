import { NavLink as RouterNavLink } from "react-router-dom";
import { House, ArrowLeftRight, PieChart, Menu, Plus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const Tab = ({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) => (
  <RouterNavLink
    to={to}
    end={to === "/"}
    className={({ isActive }) =>
      cn("flex min-h-12 flex-1 flex-col items-center gap-0.5 pt-1 text-xs font-medium", isActive ? "text-primary" : "text-muted-foreground")
    }
  >
    {({ isActive }) => (
      <>
        <Icon className="h-6 w-6" strokeWidth={isActive ? 2.4 : 1.9} />
        {label}
      </>
    )}
  </RouterNavLink>
);

const BottomNav = ({ onAdd }: { onAdd: () => void }) => (
  <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background safe-area-bottom lg:hidden">
    <div className="mx-auto flex max-w-lg items-start justify-around px-1 pb-2 pt-1.5 md:max-w-2xl">
      <Tab to="/" icon={House} label="Accueil" />
      <Tab to="/transactions" icon={ArrowLeftRight} label="Mouvements" />
      <div className="flex flex-1 justify-center">
        <button
          onClick={onAdd}
          aria-label="Noter une opération"
          className="grid h-[54px] w-[54px] place-items-center rounded-full bg-action text-action-foreground transition-transform active:scale-95"
        >
          <Plus className="h-7 w-7" strokeWidth={2.4} />
        </button>
      </div>
      <Tab to="/budget" icon={PieChart} label="Budget" />
      <Tab to="/more" icon={Menu} label="Plus" />
    </div>
  </nav>
);

export default BottomNav;
