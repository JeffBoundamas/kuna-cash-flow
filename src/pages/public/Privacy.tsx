import PublicLayout from "@/components/public/PublicLayout";
import { BRAND_NAME, PUBLISHER } from "@/lib/brand";

const Privacy = () => (
  <PublicLayout title="Politique de confidentialité">
    <p>Cette politique explique comment {PUBLISHER.name} traite les données des utilisateurs de {BRAND_NAME}.</p>
    <section>
      <h2>Données traitées</h2>
      <ul>
        <li>Compte : nom, adresse email, numéro de téléphone (facultatif).</li>
        <li>Données financières saisies : transactions, catégories, moyens de paiement, budgets, objectifs, tontines, obligations.</li>
        <li>SMS de paiement que vous choisissez d'importer.</li>
        <li>Préférences de notification et accord WhatsApp (avec sa date).</li>
      </ul>
    </section>
    <section>
      <h2>Finalités</h2>
      <p>Fournir le service : suivi de vos finances, rapports, rappels. Vos données ne sont ni vendues ni utilisées à des fins publicitaires.</p>
    </section>
    <section>
      <h2>Hébergement</h2>
      <p>Les données sont hébergées chez un prestataire d'hébergement cloud sécurisé ; l'accès est limité à votre compte.</p>
    </section>
    <section>
      <h2>Durée de conservation</h2>
      <p>Vos données sont conservées tant que votre compte est actif, puis supprimées à votre demande de suppression du compte.</p>
    </section>
    <section>
      <h2>WhatsApp</h2>
      <ul>
        <li>Finalité : vous envoyer vos rappels (cotisations, obligations) et rapports.</li>
        <li>Les messages ne sont envoyés qu'au titulaire du compte, et seulement après son accord explicite donné dans l'application.</li>
        <li>Vous pouvez vous désinscrire à tout moment depuis les réglages de notification de l'application.</li>
      </ul>
    </section>
    <section>
      <h2>Saisie vocale (fonction à venir)</h2>
      <p>Lorsque cette fonction sera disponible, l'audio dicté sera transmis à un fournisseur d'intelligence artificielle pour transcription, et ne sera pas conservé après la transcription.</p>
    </section>
    <section>
      <h2>Vos droits</h2>
      <p>Vous disposez d'un droit d'accès, de rectification et de suppression de vos données. Écrivez à <a className="underline" href={`mailto:${PUBLISHER.email}`}>{PUBLISHER.email}</a>.</p>
    </section>
  </PublicLayout>
);

export default Privacy;
