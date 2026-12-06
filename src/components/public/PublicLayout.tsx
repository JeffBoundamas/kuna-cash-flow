import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BRAND_NAME, PUBLISHER } from "@/lib/brand";

export const PUBLIC_LINKS = [
  { to: "/a-propos", label: "À propos" },
  { to: "/confidentialite", label: "Confidentialité" },
  { to: "/conditions", label: "Conditions" },
];

const PublicLayout = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="min-h-screen flex flex-col bg-background">
    <header className="border-b border-border">
      <div className="mx-auto max-w-3xl flex items-center justify-between px-4 py-3">
        <Link to="/a-propos" className="flex items-center gap-2">
          <img src="/logo.png" alt={BRAND_NAME} className="h-9 w-9" />
          <span className="font-bold font-display text-primary">{BRAND_NAME}</span>
        </Link>
        <Button asChild size="sm" className="rounded-xl">
          <Link to="/auth">Se connecter</Link>
        </Button>
      </div>
    </header>

    <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold font-display mb-6">{title}</h1>
      <div className="space-y-6 text-sm leading-relaxed [&_h2]:text-base [&_h2]:font-bold [&_h2]:font-display [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
        {children}
      </div>
    </main>

    <footer className="border-t border-border bg-muted/40">
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-4 text-xs text-muted-foreground">
        <nav className="flex flex-wrap gap-4">
          {PUBLIC_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="hover:text-foreground underline-offset-2 hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
        <address className="not-italic space-y-0.5">
          <p className="font-semibold text-foreground">Éditeur : {PUBLISHER.name}</p>
          <p>{PUBLISHER.address}</p>
          <p>{PUBLISHER.phone} · <a href={`mailto:${PUBLISHER.email}`} className="underline">{PUBLISHER.email}</a> · <a href={`https://${PUBLISHER.website}`} className="underline" target="_blank" rel="noreferrer">{PUBLISHER.website}</a></p>
          <p>{PUBLISHER.capital} · {PUBLISHER.rccm} · {PUBLISHER.nif}</p>
        </address>
        <p>© {new Date().getFullYear()} {BRAND_NAME}</p>
      </div>
    </footer>
  </div>
);

export default PublicLayout;
