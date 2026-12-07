# 3 changements : première dépense, tableau de bord, écran /auth

Vérifié dans le code : `checkBalanceSufficiency` bloque toute dépense qui ferait passer le solde sous zéro, sauf si le compte autorise un solde négatif (`allow_negative_balance`). La fonction n'est pas modifiée.

## 1) Première dépense débloquée
**QuickAddModal.tsx** et **AddTransactionSheet.tsx** :
- On ne bloque plus une dépense sur un compte de type `cash` ou `mobile_money` (champ `method_type`) quand la fonction renvoie une erreur ; on calcule d'abord `nouveauSolde = currentBalance + montant`. Les autres types de compte gardent le refus actuel.
- Après l'enregistrement, si `nouveauSolde < 0`, un toast non destructif s'affiche : « Votre solde {nom} passe à {nouveauSolde en fr-FR} FCFA. Ajuster mon solde de départ ? ». Le signe moins est le caractère « − » (U+2212). Le toast porte un bouton « Ajuster » (`ToastAction`) qui envoie vers `/accounts?edit={id}` via `useNavigate`.
- En mode hors connexion, la dépense passe par la file d'attente existante et le toast reste le même. Rien n'est modifié dans ce mode.

**Accounts.tsx** :
- On lit `?edit=` avec `useSearchParams`. Dès que les comptes sont chargés et que l'identifiant correspond, on appelle la fonction d'édition existante (`setEditPM`) pour ouvrir PaymentMethodSheet sur ce compte, puis on retire le paramètre de l'adresse (`replace: true`).

## 2) Tableau de bord — Dashboard.tsx
- Si `monthlyIncome === 0`, le toast « Reste à vivre négatif » ne s'affiche pas.
- Dans ce même cas, la carte « Reste à vivre / jour » est remplacée par une carte neutre (`bg-muted`), sans rouge : « Ajoutez votre revenu du mois pour voir votre reste à vivre ».
- **La carte reste du texte simple**, car l'ajout rapide est géré par AppLayout et non par le tableau de bord. Pour la rendre cliquable, il faudrait modifier un fichier hors du périmètre.
- Si `monthlyIncome > 0`, rien ne change.

## 3) Écran /auth — Auth.tsx
- On lit `?mode=register` avec `useSearchParams` pour initialiser l'onglet Inscription.
- Une fonction locale `traduireErreurAuth(err)` fait la correspondance à partir du message ou du code d'erreur :
  - `invalid_credentials` / « Invalid login credentials » → « E-mail ou mot de passe incorrect. »
  - « Email not confirmed » → « Confirmez d'abord votre e-mail : ouvrez le lien reçu dans votre boîte mail. »
  - « Password should be at least » / `weak_password` → « Le mot de passe doit faire au moins 6 caractères. »
  - « User already registered » / `user_already_exists` → « Un compte existe déjà avec cet e-mail. Connectez-vous. »
  - « Failed to fetch » → « Pas de connexion. Vérifiez votre réseau et réessayez. »
  - tout autre cas → « Une erreur est survenue. Réessayez. »
- Cette traduction s'applique à la connexion, à l'inscription et à « Mot de passe oublié ».
- Inscription sans session renvoyée : on garde en mémoire l'adresse saisie, on affiche sous le formulaire « Compte créé. Ouvrez l'e-mail envoyé à {adresse} et cliquez sur le lien pour activer votre compte. », puis on bascule sur Connexion. Le message reste affiché.
- Inscription avec session renvoyée : aucun message de vérification.

## Critères d'acceptation
1. Une dépense de 5 000 sur un compte Espèces à 3 000 est enregistrée, le toast affiche « −2 000 FCFA » avec le bouton « Ajuster », et le clic ouvre la feuille d'édition du bon compte.
2. Les transferts, objectifs, tontines, obligations et l'édition de transaction gardent leur refus actuel.
3. Avec un revenu du mois à 0, la carte neutre s'affiche sans le toast rouge.
4. `/auth?mode=register` ouvre directement l'onglet Inscription, et les erreurs s'affichent en français.

## Estimation
Environ **3 à 4 crédits** pour le Build (4 fichiers, petites modifications).
