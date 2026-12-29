# Cahier des charges fonctionnel - CRM BTP Algérie

| | |
|---|---|
| **Produit** | CRM BTP, plateforme SaaS B2B de gestion commerciale et de chantiers |
| **Marché cible** | Entreprises du BTP en Algérie : entreprises générales, artisans, promoteurs, bureaux de conduite de travaux |
| **Version du document** | 1.0 (29/12/2026) |
| **Statut** | Vivant : à mettre à jour à chaque module livré |

Légende des statuts utilisée dans ce document :

- **Livré** : fonctionnel de bout en bout (interface + API + base de données).
- **API prête** : l'API backend existe, l'écran utilise encore des données de démonstration.
- **Maquette** : l'écran existe avec des données de démonstration, aucune API.
- **À faire** : ni écran ni API.

---

## 1. Contexte et objectifs

Les entreprises du BTP algériennes gèrent encore majoritairement leurs prospects, devis, chantiers et encaissements sur papier, Excel et WhatsApp. Les conséquences : devis perdus, relances oubliées, situations de travaux mal suivies, créances non recouvrées et aucune vision de la rentabilité par chantier.

Objectifs du produit :

1. Centraliser le cycle commercial complet : prospect, visite, devis, contrat, chantier, facturation, encaissement.
2. Suivre l'exécution des chantiers : tâches, équipes, matériaux, documents, avancement.
3. Donner au gérant une vision financière : chiffre d'affaires, créances, marge par chantier.
4. Respecter les spécificités algériennes : DZD, TVA 19 %, NIF / NIS / RC / AI, 58 wilayas, numéros de téléphone algériens, interface français / arabe (RTL).
5. Être vendu en SaaS multi-entreprise, avec des données strictement isolées par entreprise.

## 2. Périmètre

**Inclus** : gestion commerciale (CRM), devis, contrats, suivi de chantiers, équipes, stocks, paiements, documents, rapports, paramètres d'entreprise, gestion des utilisateurs et des rôles.

**Exclus de la version 1** : comptabilité générale complète, paie, déclarations fiscales (G50), application mobile native, signature électronique qualifiée.

## 3. Acteurs et rôles

Chaque utilisateur appartient à une seule entreprise (tenant). Un même email peut exister dans plusieurs entreprises (unicité sur le couple entreprise + email) ; l'écran *Choix de l'entreprise* permet alors de choisir l'espace.

| Rôle | Code | Description | Droits principaux |
|---|---|---|---|
| Gérant / administrateur | `ADMIN` | Propriétaire du compte entreprise, créé à l'inscription | Tout, y compris utilisateurs, paramètres, abonnement |
| Conducteur de travaux / manager | `MANAGER` | Pilote les chantiers et l'équipe | Clients, prospects, devis, chantiers, plannings ; consultation des utilisateurs |
| Commercial | `COMMERCIAL` | Prospection et devis | Prospects, clients, visites, devis |
| Employé / chef d'équipe | `EMPLOYEE` | Terrain | Tâches qui lui sont affectées, pointage, photos |

Règles RBAC actuellement appliquées par l'API : liste et consultation des utilisateurs réservées à `ADMIN` et `MANAGER` ; création et modification des utilisateurs réservées à `ADMIN`.

> **Écart à corriger** : les routes clients, prospects et visites sont aujourd'hui accessibles à tous les rôles authentifiés, y compris la suppression. Exigence : seuls `ADMIN` et `MANAGER` peuvent supprimer ; `EMPLOYEE` en lecture seule.

## 4. Exigences fonctionnelles par module

### 4.1 Authentification et compte entreprise - **Livré**

| ID | Exigence |
|---|---|
| AUTH-01 | Inscription d'une entreprise : raison sociale, wilaya, téléphone, corps d'état, prénom, nom, email, mot de passe. Crée l'entreprise et son compte `ADMIN`. |
| AUTH-02 | Connexion par email et mot de passe. Un mot de passe erroné renvoie une erreur et n'ouvre jamais de session. |
| AUTH-03 | Session par jeton d'accès (15 min) et jeton de rafraîchissement (7 jours). Le jeton d'accès est renouvelé automatiquement sans déconnecter l'utilisateur. |
| AUTH-04 | Déconnexion : révocation du jeton de rafraîchissement côté serveur. |
| AUTH-05 | Limitation des tentatives : 15 connexions et 10 inscriptions par minute et par adresse IP. |
| AUTH-06 | Mot de passe oublié et vérification de compte (écrans présents, **envoi d'email à faire**). |

Règles de validation (identiques côté interface et API) :

- Mot de passe : 8 caractères minimum, au moins une majuscule, une minuscule et un chiffre.
- Téléphone : numéro algérien, `0` / `+213` / `00213` suivi d'un mobile `5`, `6`, `7` (9 chiffres) ou d'un fixe `2`, `3`, `4` (8 chiffres) ; espaces, points et tirets acceptés.
- Wilaya : une des 58 wilayas, avec ou sans code (`16 - Alger` ou `Alger`).

### 4.2 Clients et maîtres d'ouvrage - **Livré**

| ID | Exigence |
|---|---|
| CLI-01 | Lister les clients de l'entreprise (jusqu'à 100 par page), du plus récent au plus ancien. |
| CLI-02 | Créer un client : type (particulier / entreprise), nom ou raison sociale, téléphone, email, adresse, wilaya, commune, source, notes. |
| CLI-03 | Identifiants fiscaux pour les entreprises : NIF, NIS, RC. |
| CLI-04 | Modifier un client, y compris son statut (actif / inactif). |
| CLI-05 | Supprimer un client après confirmation (suppression logique : la ligne est conservée avec une date de suppression). |
| CLI-06 | Rechercher par nom, téléphone (chiffres seuls), email, wilaya, commune, NIF ou RC ; filtrer par type et par statut. |
| CLI-07 | Fiche client : coordonnées, identifiants fiscaux, source, notes, dates de création et de modification. |
| CLI-08 | Lien d'appel direct et lien WhatsApp (mobiles uniquement). |
| CLI-09 | Onglets chantiers, devis et paiements du client : **à relier** quand ces modules seront livrés. |
| CLI-10 | Contacts multiples par client (table `contacts` présente en base) : **À faire**. |

### 4.3 Prospects (leads) - **API prête**

| ID | Exigence |
|---|---|
| LEAD-01 | Créer un prospect : titre, client lié (optionnel), valeur estimée, date de clôture prévue, commercial assigné. |
| LEAD-02 | Pipeline par statut : `NOUVEAU`, `CONTACTE`, `QUALIFICATION`, `VISITE`, `DEVIS`, `NEGOCIATION`, `GAGNE`, `PERDU`. Changement de statut par glisser-déposer (vue Kanban). |
| LEAD-03 | Conversion d'un prospect gagné en client et en chantier. |
| LEAD-04 | Valeur pondérée du pipeline et taux de transformation. |

### 4.4 Visites et métrés - **API prête**

| ID | Exigence |
|---|---|
| VIS-01 | Planifier une visite liée à un client ou un prospect : date et heure, adresse, description, technicien assigné. |
| VIS-02 | Statuts : `PLANIFIEE`, `CONFIRMEE`, `TERMINEE`, `ANNULEE`. |
| VIS-03 | Saisie des métrés et photos pendant la visite, réutilisables dans le devis. |
| VIS-04 | Rappel au client par SMS ou WhatsApp la veille (**À faire**). |

### 4.5 Historique (timeline) - **API prête**

| ID | Exigence |
|---|---|
| TL-01 | Journal chronologique des événements d'un client ou d'un prospect (appel, visite, devis envoyé, paiement...). |
| TL-02 | Ajout manuel d'une note ; ajout automatique lors des actions clés. |

### 4.6 Devis (DQE) - **Maquette**

| ID | Exigence |
|---|---|
| DEV-01 | Créer un devis par lots et articles : désignation, unité (m², m³, ml, U, forfait), quantité, prix unitaire HT. |
| DEV-02 | Calculs : total HT par lot, remise, TVA 19 %, total TTC, montant en lettres. |
| DEV-03 | Numérotation automatique `DEV-AAAA-NNN` par entreprise. |
| DEV-04 | Statuts : brouillon, envoyé, en négociation, accepté, refusé, expiré ; durée de validité. |
| DEV-05 | Export PDF au format A4 avec en-tête de l'entreprise (NIF, NIS, RC, AI, RIB) et conditions de paiement. |
| DEV-06 | Bibliothèque d'articles et de prix réutilisables. |
| DEV-07 | Un devis accepté génère un contrat. |

### 4.7 Contrats et marchés - **Maquette**

| ID | Exigence |
|---|---|
| CTR-01 | Contrat issu d'un devis accepté : montant du marché, date de signature, délai d'exécution, ordre de service. |
| CTR-02 | Retenue de garantie (5 % par défaut) et cautions (soumission, bonne exécution, restitution d'avance). |
| CTR-03 | Avenants avec historique des montants. |

### 4.8 Chantiers (projets) - **Maquette**

| ID | Exigence |
|---|---|
| PRJ-01 | Chantier lié à un client et un contrat : code `CH-AAAA-NNN`, adresse, wilaya, dates prévues et réelles, budget. |
| PRJ-02 | Phases : préparation, gros œuvre, second œuvre, finitions, réception, garantie / SAV. |
| PRJ-03 | Avancement physique (%) et avancement financier. |
| PRJ-04 | Journal de chantier avec photos datées. |
| PRJ-05 | Marge prévue et marge réelle (main-d'œuvre + matériaux + sous-traitance). |

### 4.9 Tâches et planning - **Maquette**

| ID | Exigence |
|---|---|
| TSK-01 | Tâches par chantier : titre, responsable, dates, priorité, statut (vue Kanban). |
| TSK-02 | Check-lists de contrôle qualité par tâche. |
| TSK-03 | Planning Gantt avec dépendances (**À faire**). |

### 4.10 Équipes et artisans - **Maquette**

| ID | Exigence |
|---|---|
| EMP-01 | Fiche employé ou sous-traitant : métier, téléphone, taux journalier, statut. |
| EMP-02 | Affectation aux chantiers et pointage journalier. |
| EMP-03 | Coût de main-d'œuvre par chantier. |

### 4.11 Matériaux et stocks - **Maquette**

| ID | Exigence |
|---|---|
| MAT-01 | Catalogue de matériaux : unité, prix d'achat, fournisseur. |
| MAT-02 | Mouvements d'entrée et de sortie par chantier ; stock courant. |
| MAT-03 | Alerte de seuil bas et bon de commande fournisseur. |

### 4.12 Paiements et factures - **Maquette**

| ID | Exigence |
|---|---|
| PAY-01 | Facturation par situations de travaux (situation n°1, n°2...) selon l'avancement. |
| PAY-02 | Encaissements : acompte, situation, solde, restitution de retenue ; modes chèque, virement, espèces. |
| PAY-03 | État des créances par client et relances des impayés. |
| PAY-04 | Factures PDF conformes (TVA 19 %, timbre fiscal pour les paiements en espèces). |

### 4.13 Documents - **Maquette**

| ID | Exigence |
|---|---|
| DOC-01 | Stockage des plans, contrats, PV de réception et photos, classés par client et chantier. |
| DOC-02 | Téléversement et téléchargement (stockage objet type MinIO prévu). |

### 4.14 Notifications - **Maquette**

| ID | Exigence |
|---|---|
| NOT-01 | Centre de notifications : visites du jour, devis expirant, impayés, seuils de stock. |
| NOT-02 | Envoi par email, SMS et WhatsApp (**À faire**). |

### 4.15 Tableau de bord et rapports - **Maquette**

| ID | Exigence |
|---|---|
| RPT-01 | Indicateurs : chiffre d'affaires, encaissements, créances, chantiers en cours, pipeline commercial. |
| RPT-02 | Rentabilité par chantier et par client. |
| RPT-03 | Export Excel et PDF. |

### 4.16 Paramètres et utilisateurs - **Maquette (API utilisateurs prête)**

| ID | Exigence |
|---|---|
| SET-01 | Profil de l'entreprise : raison sociale, forme juridique, NIF, NIS, RC, AI, adresse, logo, RIB. |
| SET-02 | Gestion des utilisateurs : invitation, rôle, désactivation (API `/users` existante). |
| SET-03 | Préférences : langue (français / arabe), thème clair / sombre (**Livré**, mémorisés dans le navigateur). |
| SET-04 | Abonnement : plans `STARTER`, `BUSINESS`, `PRO` ; paiement CIB / Edahabia (**À faire**). |

## 5. Règles de gestion transverses

| ID | Règle |
|---|---|
| RG-01 | Isolation multi-entreprise : toute donnée métier porte un `company_id`. L'API lit l'entreprise dans le jeton et refuse (`TENANT_MISMATCH`) toute requête visant une autre entreprise. |
| RG-02 | Devise unique : dinar algérien (DZD), montants affichés avec séparateur de milliers. |
| RG-03 | TVA par défaut : 19 %. |
| RG-04 | Suppression logique pour les données métier (clients, prospects...), afin de conserver l'historique. |
| RG-05 | Toute action sensible (connexion, création d'entreprise, modification d'utilisateur) est tracée dans le journal d'audit. |
| RG-06 | Dates affichées au format `JJ/MM/AAAA`, fuseau Africa/Algiers. |

## 6. Exigences non fonctionnelles

| Domaine | Exigence |
|---|---|
| Plateformes | Application web responsive : ordinateur, tablette et téléphone, navigateurs récents. PWA installable (**À faire**). |
| Langues | Français par défaut, arabe avec affichage de droite à gauche (menu traduit ; **traduction complète à faire**). |
| Accessibilité | Navigation clavier, focus visible, libellés ARIA sur les boutons à icône, respect de la préférence « animations réduites ». |
| Sécurité | Mots de passe hachés (Argon2), jetons JWT signés, limitation de débit, en-têtes de sécurité HTTP, ports base de données et Redis non exposés hors de la machine. |
| Performance | Chargement initial inférieur à 500 Ko compressés ; pages chargées à la demande. |
| Déploiement | Docker Compose : Traefik (≥ v3.6), backend Go, frontend Angular servi par Nginx, PostgreSQL 16, Redis 7. |
| Disponibilité | Point de contrôle `GET /api/v1/health` utilisé par le healthcheck Docker. |

## 7. Architecture technique (résumé)

- **Frontend** : Angular 18 (composants autonomes, signals), servi par Nginx avec repli SPA.
- **Backend** : Go (Gin), API REST sous `/api/v1`, organisation par domaine (`internal/auth`, `clients`, `leads`, `visits`, `timeline`, `user`, `company`).
- **Données** : PostgreSQL 16, migrations SQL dans `backend/migrations` ; Redis pour la limitation de débit et les sessions.
- **Proxy** : Traefik route `/api` vers le backend et le reste vers le frontend.

## 8. Feuille de route

| Lot | Contenu | Statut |
|---|---|---|
| Lot 0 | Socle : authentification, multi-entreprise, rôles, déploiement Docker | Livré |
| Lot 1 | Clients (avec NIF / NIS / RC) | Livré |
| Lot 2 | Prospects, visites et historique branchés sur l'API ; RBAC sur les routes CRM | À faire (API prête) |
| Lot 3 | Devis (DQE + PDF), puis contrats | À faire |
| Lot 4 | Chantiers, tâches, équipes, matériaux | À faire |
| Lot 5 | Situations de travaux, paiements, créances, factures | À faire |
| Lot 6 | Tableau de bord et rapports sur données réelles | À faire |
| Lot 7 | PWA, notifications SMS / WhatsApp, abonnements et paiement en ligne, traduction arabe complète | À faire |

## 9. Critères d'acceptation généraux

Un module est considéré **Livré** quand :

1. L'écran lit et écrit les données via l'API, sans donnée de démonstration.
2. Les données d'une entreprise ne sont jamais visibles depuis une autre entreprise.
3. Les règles de validation sont identiques côté interface et côté API.
4. Les états chargement, liste vide et erreur sont gérés.
5. Le build Docker et les tests backend passent.

## 10. Glossaire

| Terme | Définition |
|---|---|
| DQE | Devis quantitatif estimatif : devis détaillé par lots et quantités |
| Situation de travaux | Facture intermédiaire calculée selon l'avancement du chantier |
| Retenue de garantie | Part du montant (souvent 5 %) retenue jusqu'à la réception définitive |
| ODS | Ordre de service : document qui lance l'exécution des travaux |
| PV de réception | Procès-verbal constatant l'achèvement des travaux (provisoire ou définitif) |
| NIF / NIS / RC / AI | Numéro d'identification fiscale, numéro d'identification statistique, registre de commerce, article d'imposition |
| Maître d'ouvrage | Client pour qui les travaux sont réalisés |
| Tenant | Entreprise cliente du SaaS, avec son espace de données isolé |
