import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import PublicLayout from "@/components/public/PublicLayout";
import { BRAND_NAME, BRAND_TAGLINE, PUBLISHER } from "@/lib/brand";

const features = [
  "Suivi des entrées et sorties sur espèces, banque et Mobile Money",
  "Catégories de dépenses et de revenus",
  "Budgets selon la règle 50/30/20",
  "Objectifs d'épargne",
  "Fonds d'urgence",
  "Tontines",
  "Obligations (engagements et créances)",
  "Rapports et rappels, y compris sur WhatsApp avec l'accord de l'utilisateur",
];

const About = () => (
  <PublicLayout title={`À propos de ${BRAND_NAME}`}>
    <p className="text-lg font-medium text-primary">{BRAND_TAGLINE}</p>
    <p>{BRAND_NAME} est une application de gestion financière personnelle, pensée pour l'Afrique centrale et les montants en FCFA.</p>
    <section>
      <h2>Ce que fait l'application</h2>
      <ul>{features.map((f) => <li key={f}>{f}</li>)}</ul>
    </section>
    <Button asChild className="rounded-xl"><Link to="/auth">Se connecter</Link></Button>
    <section>
      <h2>Éditeur</h2>
      <p>{BRAND_NAME} est édité par {PUBLISHER.name}.</p>
    </section>
  </PublicLayout>
);

export default About;
