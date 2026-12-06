import PublicLayout from "@/components/public/PublicLayout";
import { BRAND_NAME, PUBLISHER } from "@/lib/brand";

const Terms = () => (
  <PublicLayout title="Conditions d'utilisation">
    <section>
      <h2>Objet</h2>
      <p>{BRAND_NAME}, édité par {PUBLISHER.name}, est une application d'aide à la gestion de vos finances personnelles.</p>
    </section>
    <section>
      <h2>Compte</h2>
      <p>Vous êtes responsable de la confidentialité de vos identifiants et de l'exactitude des informations saisies.</p>
    </section>
    <section>
      <h2>Responsabilité</h2>
      <p>{BRAND_NAME} est un outil d'aide à la décision. Il ne constitue pas un conseil financier réglementé. Vous restez seul responsable de vos décisions financières.</p>
    </section>
    <section>
      <h2>WhatsApp</h2>
      <p>Les rappels WhatsApp sont facultatifs, envoyés uniquement au titulaire du compte après son accord dans l'application, et désactivables à tout moment dans les réglages de notification.</p>
    </section>
    <section>
      <h2>Droit applicable</h2>
      <p>Les présentes conditions sont régies par le droit gabonais.</p>
    </section>
    <section>
      <h2>Contact</h2>
      <p><a className="underline" href={`mailto:${PUBLISHER.email}`}>{PUBLISHER.email}</a> · {PUBLISHER.phone}</p>
    </section>
  </PublicLayout>
);

export default Terms;
