# Analytics RB-CapSO

Objectif : Romain veut voir le nombre de visiteurs, le nombre de clics sur
les actions qui comptent (téléphone, email, WhatsApp, Instagram), et suivre
ses indicateurs dans le temps. Une campagne Google Ads tourne en parallèle.

## État au 2026-07-22

| Élément | État |
|---|---|
| Conteneur GTM `GTM-MRM597NW` | en production sur les 3 pages |
| Propriété GA4 `G-99EMNQYCK1` | balise publiée, collecte confirmée |
| Consent Mode v2 | en production, câblé au bandeau du site |
| Dimensions personnalisées GA4 (Section, Vehicule, Forfait) | créées |
| Variables de couche de données GTM (4) | créées |
| Déclencheurs de clic (tel, mail, WhatsApp, Instagram) | créés et publiés |
| Déclencheurs `demande_reservation` et `section_vue` | créés et publiés |
| Balises GA4 (6 événements) | publiées en v3 ; conteneur courant : v4 |
| Association GA4 / Google Ads | acceptée |
| Événements clés GA4 | plus requis pour Ads (balise dédiée) ; optionnel côté GA4 |
| Stratégie d'enchères Google Ads | conservée sur Maximiser les conversions |
| Action de conversion Google Ads | **créée le 2026-07-22, balise GTM dédiée (conteneur v4)** |
| Page /stats | **en production**, protégée par mot de passe, 122 vérifications |
| Dépense publicitaire sur /stats | uniquement la dépense réelle Google Ads (métrique GA4 `advertiserAdCost`). Pas de repli manuel (décision du 23/07) : tiret tant que la synchro n'a pas propagé |
| Lieux (villes, régions) et appareils sur /stats | en production |
| Campagnes Google Ads sur /stats | **automatiques** : découvertes via GA4 (`sessionGoogleAdsCampaignName`), dépense réelle par campagne (`advertiserAdCost`), demandes attribuées, coût par demande. Zéro saisie |
| Courbe d'évolution, taux de conversion, coût par demande (pub), clics Instagram | en production |
| Demandes de test (`vehicule=test`, 21-22/07 et 05/08) | filtrées de tous les compteurs |
| Demandes de réservation sur /stats | **comptées depuis la base (table `reservations`) depuis le 2026-08-05** : tuile, courbe et dernier palier de l'entonnoir. Insensibles aux bloqueurs et aux refus de cookies ; repli sur le compteur GA4 si la base ne répond pas (champ `demandesSource`). GA4 reste la source de l'attribution (demandes pub, campagnes). La section « Les demandes en détail » liste chaque demande (van, prénom, séjour) avec son statut /app et un bilan business (réservées / en discussion / annulées) ; seul le prénom sort vers /stats, jamais nom, téléphone ou email |
| Événement `demande_reservation` sur le formulaire public | **ajouté le 2026-08-04** — manquait depuis la mise en service (voir section 2) |
| Événement `message_contact` (formulaire « Envoyer un message ») | **poussé par le code depuis le 2026-08-05**, tuile /stats en place ; déclencheur + balise GA4 **à créer dans GTM** (voir section 2) — sans eux le push reste sans effet |
| Objectifs Ads « Clic appel » / « Clic message » | **à créer** (constat de Romain, 05/08 : des appels arrivent suite à la pub, invisibles côté Ads) — procédure dans « Ce qui reste à faire » |

Vérifié de bout en bout le 2026-07-21 : sur rb-capso.com, les hits
`page_view` et `section_vue` partent bien vers `G-99EMNQYCK1`, et GA4
enregistre le trafic du flux rb-capso.

### Les événements clés ne peuvent pas être marqués tout de suite

Contrairement à ce qui était écrit ici auparavant, l'interface GA4 ne
permet **pas** de saisir un événement clé au nom. Il faut cliquer l'étoile
à côté d'un événement **déjà listé** dans Admin → Affichage des données →
Événements. Or cette liste met jusqu'à 24 h à se peupler.

Revenir le lendemain et étoiler `demande_reservation`, `clic_telephone`,
`clic_email` et `clic_whatsapp`. Depuis le 2026-07-22 ce n'est plus
nécessaire pour Google Ads (la conversion passe par une balise dédiée,
voir la section 3), mais l'étoile reste utile pour les rapports GA4.

Les identifiants de compte (numéro client Google Ads, ID de propriété GA4)
ne sont volontairement pas notés ici : **ce dépôt est public**. Ce ne sont
pas des secrets, mais les exposer facilite l'hameçonnage ciblé. Seul
`G-99EMNQYCK1` y figure, car il est public par construction, présent dans le
HTML de chaque page.

## Si GA4 affiche « Aucune donnée reçue »

Vérifié le 2026-07-21 : le site est correctement tagué et Google accepte les
données. Un `POST` vers `region1.google-analytics.com/g/collect` avec
`tid=G-99EMNQYCK1` renvoie **204** depuis le terminal.

Depuis le Chrome d'Antonin, le même appel renvoie **503**. Une extension de
blocage ou un réglage de confidentialité intercepte la requête et fabrique
cette réponse. Ce n'est ni Google, ni la propriété, ni le code du site : les
visiteurs sans bloqueur sont comptés normalement, seules les visites de test
d'Antonin ne l'étaient pas.

Ce n'est pas au niveau réseau ou DNS, sinon `curl` échouerait aussi.

Avant de soupçonner le code, refaire ce test :

```sh
curl -s -o /dev/null -w "%{http_code}\n" -X POST \
  "https://region1.google-analytics.com/g/collect?v=2&tid=G-99EMNQYCK1&cid=555000111.1784600000&en=page_view&dl=https%3A%2F%2Frb-capso.com%2F&_s=1"
```

`204` signifie que la chaîne fonctionne et que le problème est local au
navigateur. Attention, cette commande crée une vraie page vue dans les
statistiques.

## La règle de consentement

Décision d'Antonin : **l'absence de réponse vaut acceptation.**

- le visiteur clique Accepter : mesuré
- le visiteur ne clique sur rien : mesuré
- le visiteur clique « Refuser les non-essentiels » : non mesuré,
  immédiatement et à ses visites suivantes

Techniquement, `Consent Mode v2` est initialisé à `granted` sauf si
`localStorage.rb_cookies_v3` vaut `min`. Le bloc est inline dans le `<head>`
des 3 pages et **doit rester avant le snippet GTM** : sinon GA4 envoie une
page vue avant que le refus soit appliqué. Les 3 blocs sont identiques,
un `md5` sur la section le vérifie.

La clé s'incrémente à chaque nouvelle finalité : `rb_cookies` (techniques
seulement), `_v2` (mesure d'audience, 21/07), `_v3` (conversion Google Ads,
24/07 — la balise tournait depuis le 22/07 mais le bandeau ne la déclarait
pas, corrigé suite à l'audit du code de mesure). Le bandeau déclare
désormais les trois finalités et un lien « Gérer mes cookies » au pied de
page permet de revenir sur son choix. **Toute nouvelle finalité impose
d'incrémenter la clé et de mettre à jour bandeau + politique.**

### Point de fond signalé par l'audit du 24/07

Le modèle « pas de réponse = acceptation » (opt-out) reste un choix
d'Antonin assumé en connaissance de cause. La CNIL exige en principe un
consentement préalable ; en cas de contrôle, l'exposition est réelle et
porte sur RB-CapSO. Alternative documentée dans « Revenir en arrière sur
le consentement » en fin de fichier.

### Limites connues, assumées

- **Le bandeau n'existe que sur la page publique.** `/app` et `/calendar`
  portent le même conteneur et respectent un refus déjà exprimé, mais
  n'offrent aucun moyen de refuser. Or `copierLienDem()` génère des liens
  `/app?demande=...` envoyés directement aux clients : pour eux, c'est une
  page d'entrée sans bandeau. À traiter si la conformité devient un sujet.
- **La première page vue part avant tout refus.** Conséquence directe de la
  règle « pas de réponse = acceptation ». Un refus coupe la suite, pas la
  vue initiale.
- **Les chiffres sont un plancher** — sauf les demandes de réservation.
  Les visiteurs qui refusent (ou dont le navigateur bloque la mesure, cas
  du Chrome d'Antonin) ne sont pas comptés. Depuis le 2026-08-05, les
  demandes de réservation échappent à cette limite : /stats les compte
  dans la table `reservations`, que la mesure soit passée ou non.
- **Les pages admin sont incluses**, donc la navigation de Romain se mélange
  à celle des clients. Filtrer dans GA4 → Admin → Filtres de données sur le
  chemin de page si ça brouille les chiffres.

## La configuration GTM en place

Tout ce qui suit est **déjà créé et publié** (balises GA4 en version 3 ;
le conteneur courant est la version 4, qui ajoute la conversion Google Ads,
voir la section Google Ads). Cette section sert de référence pour comprendre
le câblage ou le reproduire ailleurs, pas de liste de tâches.

### 1. Les déclencheurs de clic

Variables de clic activées (**Variables** → Configurer → bloc **Clics**).

4 déclencheurs **Clic - Liens uniquement**, condition sur `Click URL` :

| Action | Condition | Nom de l'événement GA4 |
|---|---|---|
| Téléphone | contient `tel:` | `clic_telephone` |
| Email | contient `mailto:` | `clic_email` |
| WhatsApp | contient `api.whatsapp.com` | `clic_whatsapp` |
| Instagram | contient `instagram.com` | `clic_instagram` |

Une balise **Google Analytics : événement GA4** par déclencheur, sur
`G-99EMNQYCK1`. Zéro code.

Ces déclencheurs sont indispensables : la « mesure améliorée » de GA4 ne
considère pas `tel:` et `mailto:` comme des clics sortants, elle ne les
compterait donc jamais toute seule.

### 1 bis. Les variables de couche de données

Sans elles, les paramètres poussés par le site (`vehicule`, `forfait`,
`nb_nuits`, `section`) n'atteignent jamais GA4 et les dimensions
personnalisées restent vides. GTM ne les lit pas tout seul.

| Nommer la variable | Nom de la variable de couche de données |
|---|---|
| `DLV - vehicule` | `vehicule` |
| `DLV - forfait` | `forfait` |
| `DLV - nb_nuits` | `nb_nuits` |
| `DLV - section` | `section` |

Elles seront ensuite référencées comme `{{DLV - vehicule}}` dans les
paramètres des balises d'événement.

### 2. Les événements envoyés par le code

Poussés par le site dans le `dataLayer`, captés par un déclencheur
**Événement personnalisé** portant le nom exact :

- `demande_reservation`, avec `vehicule`, `forfait`, `nb_nuits`. Poussé
  seulement après écriture en base, donc une demande refusée pour dates
  indisponibles ne compte pas. Aucune donnée personnelle.

  Émis par les **deux** formulaires : celui du site public
  (`submitCalendarBooking()` dans `web/index.html`) et celui de `/app`
  (`submitDemande()`, liens `?demande=...` envoyés par Romain).

  **Trou de mesure corrigé le 2026-08-04** : du 21/07 (mise en service de la
  mesure) au 04/08, seul `/app` poussait l'événement. Les demandes faites
  depuis le formulaire public — précisément celui où atterrit le trafic
  Google Ads — n'étaient comptées ni dans GA4, ni sur /stats, ni comme
  conversion Ads. Les chiffres de demandes antérieurs au 04/08 sont donc
  sous-évalués ; les demandes elles-mêmes étaient bien en base et dans
  l'email de notification, seule la mesure manquait.
- `message_contact`, sans paramètre. Poussé par le formulaire de contact
  « Envoyer un message » du site public (`submitContact()` dans
  `web/index.html`), seulement après le succès de l'envoi web3forms : un
  envoi refusé ne compte pas. Aucune donnée personnelle — l'événement est
  nu. **Ajouté le 2026-08-05** ; auparavant ce formulaire n'émettait
  rien, même famille de trou de mesure que celui corrigé le 04/08 sur le
  formulaire de réservation.

  **À créer dans l'interface GTM, puis publier le conteneur** (rien à
  coder) : un déclencheur **Événement personnalisé** portant le nom exact
  `message_contact`, et une balise **Google Analytics : événement GA4**
  sur `G-99EMNQYCK1`, nom d'événement `message_contact`, sans paramètre —
  aucune variable de couche de données à créer. Tant que le conteneur
  n'est pas republié, le push du site reste sans effet.

  **Pas de conversion Google Ads** : un message est un contact, pas une
  demande de réservation ; le brancher sur l'action « Demande de
  réservation » gonflerait les conversions et fausserait le coût par
  demande. Si un objectif Ads dédié devient utile un jour, suivre la
  procédure « Clic appel / Clic message » (section « Ce qui reste à
  faire »), catégorie « Contact ».

  Sur /stats : tuile « Messages de contact », champ `messagesContact` de
  `web/api/stats.js`. Compteur GA4 pur — web3forms envoie l'email sans
  rien stocker, il n'existe donc pas de registre en base pour fiabiliser
  ce chiffre : c'est un plancher, comme les clics. Pour une validation en
  production, pousser `{ event: 'message_contact', vehicule: 'test' }` :
  comme pour les demandes, `vehicule=test` est écarté des compteurs.
- `section_vue`, avec `section`. Une fois par section et par chargement.
  Valeurs : `vans`, `penelop`, `peggy`, `tente`, `conception`, `apropos`,
  `faq`, `contact`, `devis`.

Les slugs de véhicules sont alignés sur ceux de la réservation (`penelop`
sans `e`), pour pouvoir croiser vues et conversions par véhicule.

Dans chacune de ces deux balises, renseigner les **paramètres
d'événement**, sinon GA4 reçoit l'événement mais pas son contenu :

| Balise | Paramètre | Valeur |
|---|---|---|
| `demande_reservation` | `vehicule` | `{{DLV - vehicule}}` |
| | `forfait` | `{{DLV - forfait}}` |
| | `nb_nuits` | `{{DLV - nb_nuits}}` |
| `section_vue` | `section` | `{{DLV - section}}` |

Puis marquer les événements clés : voir la note en haut de ce document,
l'étoile n'est disponible qu'une fois l'événement listé par GA4, ce qui
prend jusqu'à 24 h.

## Le tableau de bord de Romain : /stats

**En production** sur `rb-capso.com/stats`. Page protegee par mot de passe
sur le site, plutot qu'un outil Google. Romain ouvre une URL, tape un mot
de passe, voit ses chiffres. Pas de compte Google, pas d'app, pas
d'interface a apprendre.

- `web/stats/index.html` : la page, dans la charte du site, lisible sur
  telephone
- `web/api/stats.js` : fonction serverless Vercel qui interroge l'API GA4
- `web/api/stats.test.js` : verification hors ligne, `node web/api/stats.test.js`

Affiche : visiteurs, demandes de reservation, clics telephone/WhatsApp/
email, messages de contact, sources de trafic (traduites et expliquees),
quel van interesse,
villes / regions / appareils, la depense publicitaire, et la gestion des
campagnes. Periode reglable 7 / 30 / 90 jours.

**Depense publicitaire, connectee a Google Ads via GA4.** Plutot que l'API
Google Ads (developer token a valider a la main), la fonction lit la
metrique GA4 `advertiserAdCost` : la depense Ads remonte dans GA4 quand le
lien GA4<->Ads est actif (compte Ads de Romain relie a la propriete). Si le
cout reel est positif, la page l'affiche "synchronisee avec Google Ads"
avec le nombre de clics ; sinon un tiret et une note expliquant la
propagation (24-48 h). Pas de budget saisi a la main: decision d'Antonin
du 23/07, un tiret honnete vaut mieux qu'un montant perime.

La cle du compte de service ne peut pas vivre dans la page: elle donnerait
a n'importe qui l'acces aux donnees. Elle reste dans la fonction, qui ne
renvoie que des nombres. Le mot de passe est verifie au meme endroit, un
controle en JavaScript cote page se contournant en quelques secondes.

### Mise en service, une seule fois — DEJA FAITE

Les variables sont posees dans Vercel et la page est en service. La
procedure ci-dessous reste ici pour reference (re-provisioning, autre
projet). Ne pas la rejouer sans raison.

**1. Activer l'API et creer un compte de service**

<https://console.cloud.google.com> → creer ou choisir un projet →
**API et services** → activer **Google Analytics Data API** →
**Identifiants** → Creer → **Compte de service** → puis, sur le compte
cree, onglet **Cles** → Ajouter une cle → **JSON**. Un fichier se
telecharge.

**2. Donner a ce compte l'acces en lecture a GA4**

GA4 → Admin → **Gestion des acces a la propriete** → `+` → coller
l'adresse du compte de service (elle finit par
`.iam.gserviceaccount.com`) → role **Lecteur**.

**3. Renseigner les variables dans Vercel**

Projet rb-capso → Settings → **Environment Variables** :

| Variable | Valeur |
|---|---|
| `STATS_PASSWORD` | le mot de passe donne a Romain, long de preference |
| `GA_PROPERTY_ID` | l'identifiant numerique de la propriete GA4 |
| `GA_SA_EMAIL` | le champ `client_email` du fichier JSON |
| `GA_SA_KEY` | le champ `private_key` du fichier JSON, tel quel |
| `SUPABASE_URL` | URL du projet Supabase (stockage des campagnes saisies à la main) |
| `SUPABASE_SERVICE_KEY` | clé service_role du même projet, secrète |

**Le fichier JSON est un secret.** Il ne doit jamais entrer dans ce depot,
qui est public, ni etre colle dans une conversation. Le copier directement
du fichier vers Vercel.

**4. Redeployer**, sinon les variables ne sont pas prises en compte.

### Ce que la page affiche

Visiteurs, visites, temps moyen de visite, demandes de reservation, taux
de conversion, clics telephone / WhatsApp / email / Instagram, messages
de contact, sources de trafic expliquees, quel van interesse, parcours de l'internaute
(entonnoir en personnes), villes / regions / appareils, courbe
d'evolution, depense publicitaire reelle et campagnes Google Ads
automatiques. Periode reglable sur 7, 30 ou 90 jours.

## Google Ads : fait le 2026-07-22, voie balise dédiée

Le plan initial (import de l'événement clé GA4) a été abandonné : GA4
n'accepte de marquer un événement clé qu'une fois l'événement reçu et
traité, et `demande_reservation` n'avait encore jamais été déclenché par un
vrai client. La balise Ads dédiée fonctionne immédiatement, sans attendre,
et son attribution au clic est plus fine pour les enchères.

Ce qui est en place :

- **Action de conversion** « Demande de réservation » dans le compte
  Google Ads RB CAPSO (propriété de Romain, numéro noté hors dépôt) : catégorie
  « Envoi de formulaire de lead », action principale, une conversion par
  clic, même valeur (1 EUR) par conversion, attribution basée sur les
  données. Identifiants : `AW-18318860933` / libellé
  `xqLgCKzztdQcEIXFjp9E`.
- **GTM version 4** : balise « Lien de conversion » sur All Pages (sans
  elle, l'attribution casse sur iOS) + balise « Suivi des conversions
  Google Ads » déclenchée sur l'événement `demande_reservation` existant.
- **GTM version 5 (2026-07-22 soir)** : balise « Balise Google »
  `AW-18318860933` sur Initialization - All Pages. Le diagnostic Google
  Ads « Votre site Web ne comporte pas de balise Google » exige un tag AW
  site-wide, la balise de conversion seule (déclenchée à l'événement) ne
  lui suffit pas. Chaque page vue émet désormais un ping ads
  (`google.com/ccm/collect`) qui respecte le Consent Mode ; le diagnostic
  se met à jour sous 24-72 h.
- **Objectif « Achat » supprimé** : la campagne Performance Max avait été
  créée avec un objectif Achat dont l'action n'avait jamais été installée
  (état « Mauvaise configuration », 0 conversion). L'action a été
  supprimée ; « Envoi de formulaire de lead » est désormais le seul
  objectif par défaut du compte, et la campagne (1 sur 1) optimise dessus.
- La stratégie d'enchères reste **Maximiser les conversions** : la bascule
  vers Maximiser les clics n'a plus de raison d'être puisque l'action de
  conversion existe et enregistrera dès la première demande.
- Le « suivi avancé des conversions » (envoi de données client hachées à
  Google) a été volontairement **refusé** : nouvelle finalité de
  consentement non couverte par le bandeau actuel.

**Ne jamais importer en plus l'événement GA4 `demande_reservation` dans
Google Ads** : chaque demande serait comptée deux fois et fausserait le
coût par conversion.

À savoir :

- L'état « Non vérifiée / Mauvaise configuration » de l'action est normal
  tant qu'aucune vraie demande n'a déclenché la balise. Il se met à jour
  tout seul après la première conversion (ou détection du tag par Google,
  quelques jours au plus).
- Des événements GA4 `demande_reservation` de **test** (`vehicule=test`)
  existent : le 2026-07-21 (Measurement Protocol, voie « événement clé »
  abandonnée), le 2026-07-22 (push dataLayer sur le site live pour
  activer la balise Ads : le ping `googleadservices.com/pagead/conversion/`
  est parti, sans gclid donc **aucune conversion comptée** côté Ads, mais
  la balise est désormais détectée par Google), et le 2026-08-05 (deux
  soumissions du formulaire public, Supabase et web3forms simulés, pour
  valider le correctif du 04/08 puis le retour arrière consentement).
  Chacun compte pour 1 demande dans GA4 à sa date, tous filtrés de /stats
  par le filtre `vehicule=test`. Aucune réservation en base.
- Un troisième événement de test existe : le 2026-08-05, validation de
  bout en bout du correctif du formulaire public (commit `7ad6d87`) sur le
  site live. Vérifié par Resource Timing : hit `g/collect` avec
  `en=demande_reservation`, `ep.vehicule=test`, `ep.forfait=non_precise`,
  `epn.nb_nuits=2`, plus le ping `googleadservices.com/pagead/conversion/`
  (sans gclid, rien compté côté Ads). Supabase et web3forms étaient
  simulés : aucune réservation en base, aucun email. Filtré de /stats
  comme les précédents (`vehicule=test`).
- Vérifier que le conteneur publié porte bien la conversion :
  `curl -s "https://www.googletagmanager.com/gtm.js?id=GTM-MRM597NW" | grep -c xqLgCKzztdQcEIXFjp9E`
  doit renvoyer au moins 1.

Attention : la publicité est une nouvelle finalité au sens du consentement.
Depuis le 2026-07-22 la politique cookies mentionne la mesure de conversion
Google Ads (cookies `_gcl_*`) ; le bandeau, lui, ne parle toujours que de
mesure d'audience. Si le reciblage ou le suivi avancé est activé un jour,
incrémenter la clé (`rb_cookies_v3`) et mettre les deux textes à jour.
**Tenté et annulé le 2026-08-05** : passer `ad_personalization` et
`ad_user_data` à `denied` par défaut. L'hypothèse notée ici (« la balise de
conversion n'a besoin que d'`ad_storage` ») est **fausse en pratique** :
testé en production avec le protocole `vehicule=test`, l'événement GA4
part bien (`gcs=G111`) mais la balise de conversion Ads n'émet **aucune**
requête — ni `googleadservices.com/pagead/conversion`, ni ping cookieless
`ccm/collect` (les seuls pings ccm observés sont des `page_view` de la
balise AW site-wide). Avec `ad_user_data=denied`, Google supprime
l'envoi de la conversion. Retour arrière le jour même (commit revert).
Ne pas retenter sans accepter de perdre le comptage des conversions.

## Provenance notée sur chaque demande (2026-12-04)

À l'envoi d'une demande, le site lit le cookie posé par Google (`_gcl_aw`, `_gcl_gb`,
`_gcl_ag`) et ajoute `[Provenance : Google Ads, clic du JJ/MM/AAAA]` à la fin des notes.
Romain le voit sur la carte de la demande dans /app (badge « GOOGLE ADS ») et, pour le
formulaire public, dans l'email de notification (s'il y répond en citant le message, le
client peut lire la mention). Rien n'est noté si le visiteur a refusé les cookies ; Safari
peut effacer le cookie au bout de quelques jours : l'absence de mention ne prouve pas
que la demande ne vient pas de la pub. Appels et WhatsApp ne sont pas couverts.

## Ce qui reste à faire

### Objectifs Google Ads : clic appel et clic message

Constat de Romain (2026-08-05) : des clients l'**appellent** suite à la
pub. Or côté Google Ads, seule « Demande de réservation » compte comme
conversion : les appels et messages générés par la campagne sont
invisibles dans les résultats Ads, et la stratégie « Maximiser les
conversions » optimise sur les seules demandes de formulaire, alors
qu'une partie des prospects convertit par téléphone.

Sur le site, « appel » = le lien `tel:+33685757566` et « message » = le
lien WhatsApp (`api.whatsapp.com`), tous deux dans la section contact.
Leurs clics sont déjà mesurés en GA4 (`clic_telephone`, `clic_whatsapp`,
visibles sur /stats) : les déclencheurs GTM existent (section 1). Il n'y
a donc **aucun code à modifier** — tout se passe dans Google Ads puis
GTM, même voie « balise dédiée » que pour « Demande de réservation ».

#### 1. Créer les deux actions de conversion (Google Ads)

Compte Google Ads RB CAPSO → Objectifs → Conversions → Récapitulatif →
**Nouvelle action de conversion** → Site Web → rb-capso.com → ignorer
les suggestions automatiques → « Ajouter une action de conversion
manuellement ». Deux actions, mêmes réglages que « Demande de
réservation » sauf mention :

| Réglage | Clic appel | Clic message |
|---|---|---|
| Nom | `Clic appel` | `Clic message (WhatsApp)` |
| Catégorie | « Contact » (ou « Appel téléphonique » si le libellé proposé colle mieux — la catégorie ne joue que sur le regroupement des rapports) | « Contact » |
| Valeur | 1 EUR, identique pour chaque conversion | idem |
| Comptabilisation | Une conversion par clic | idem |
| Attribution | Basée sur les données | idem |
| Action | **Principale** (voir garde-fou ci-dessous) | **Principale** |

**Principale ou secondaire ?** Principale = la conversion entre dans la
colonne « Conversions » et la campagne enchérit dessus — c'est le but,
puisque les appels sont un vrai résultat de la pub. Garde-fou : un clic
sur un numéro demande moins d'effort qu'un formulaire rempli ; si au fil
des semaines la campagne se met à produire surtout des « Clic appel »
bon marché et plus aucune demande de réservation, repasser ces actions
en « Secondaire » (elles restent comptées, mais n'influencent plus les
enchères).

À la fin de chaque création, choisir « Utiliser Google Tag Manager » et
noter le **libellé de conversion** propre à chaque action (l'ID est le
même pour tout le compte : `AW-18318860933`).

#### 2. Câbler dans GTM (conteneur `GTM-MRM597NW`)

Le « Lien de conversion » (All Pages) et la balise Google
`AW-18318860933` existent déjà — **ne pas les dupliquer**. Il ne manque
que deux balises :

| Balise | Type | Déclencheur (existant, section 1) |
|---|---|---|
| `Ads - Conversion - Clic appel` | Suivi des conversions Google Ads, ID `AW-18318860933`, libellé « Clic appel » | Clic - Liens uniquement, `Click URL` contient `tel:` |
| `Ads - Conversion - Clic message` | idem, libellé « Clic message » | Clic - Liens uniquement, `Click URL` contient `api.whatsapp.com` |

Publier le conteneur (nouvelle version), puis vérifier que chaque
libellé est bien dans le conteneur servi (≥ 1 pour chacun) :

```sh
curl -s "https://www.googletagmanager.com/gtm.js?id=GTM-MRM597NW" | grep -c "LIBELLE_APPEL"
```

Test réel : sur rb-capso.com, un clic sur le lien téléphone doit émettre
un ping `googleadservices.com/pagead/conversion/` (onglet Réseau).
Sans `gclid` — visite hors pub, test interne — le ping part mais **rien
n'est compté** côté Ads : pas besoin d'un filtre `vehicule=test` ici.

#### Pièges connus

- **Ne pas importer en plus les événements GA4 `clic_telephone` /
  `clic_whatsapp` dans Google Ads** : chaque clic serait compté deux
  fois — même piège que pour `demande_reservation`.
- **Consentement : rien à faire.** La mesure de conversion Google Ads
  est une finalité déjà déclarée (`rb_cookies_v3`, politique cookies
  avec les cookies `_gcl_*`) ; deux actions de plus dans la même
  finalité n'imposent ni nouvelle clé ni mise à jour du bandeau.
  Rappel du test du 05/08 : pour un visiteur avec `ad_user_data=denied`,
  ces balises n'émettront rien — comportement attendu.
- L'état « Non vérifiée » des nouvelles actions est normal jusqu'au
  premier clic réel après publication du conteneur.
- **Trou de mesure découvert au passage, corrigé le 2026-08-05** : le
  formulaire « Envoyer un message » de la section contact
  (`submitContact()`) n'émettait aucun événement. Il pousse désormais
  `message_contact` après succès web3forms (voir section 2) ; le
  déclencheur et la balise GA4 restent à créer dans GTM.

### Le tableau de bord de Romain, dans Looker Studio

L'application mobile GA4 ne convient pas ici : elle n'a pas de tableau de
bord personnalisable, et sa section Publicité est quasi absente sur mobile.
Romain ne pourrait pas voir en un coup d'oeil ce que coûtent ses annonces à
côté de ce que rapporte son site.

Looker Studio est gratuit, connecte GA4 et Google Ads nativement, et produit
une page que Romain ouvre depuis un lien puis ajoute à son écran d'accueil.

**À faire seulement une fois les premières conversions enregistrées**, sinon
les champs à poser dans le tableau de bord n'existent pas encore.

#### Créer le rapport

1. <https://lookerstudio.google.com> → Créer → Rapport
2. Ajouter des données → **Google Analytics** → propriété RB-CapSO
3. Ajouter une seconde source → **Google Ads** → le compte RB-CapSO
4. Fichier → Paramètres du rapport → période par défaut : **30 derniers
   jours**

#### Les blocs, dans cet ordre

Romain lit du haut vers le bas sur un téléphone. Mettre les chiffres qui
décident en premier, le détail ensuite.

**Ligne 1, les résultats (source GA4)**

| Bloc | Type | Métrique |
|---|---|---|
| Visiteurs | Scorecard | `Utilisateurs actifs` |
| Demandes de réservation | Scorecard | `Nombre d'événements`, filtré sur `demande_reservation` |
| Clics téléphone | Scorecard | `Nombre d'événements`, filtré sur `clic_telephone` |
| Clics WhatsApp | Scorecard | `Nombre d'événements`, filtré sur `clic_whatsapp` |

Pour filtrer un scorecard sur un événement : panneau de droite → Filtre →
Ajouter un filtre → `Nom de l'événement` **Égal à** `demande_reservation`.

**Ligne 2, le coût (source Google Ads)**

| Bloc | Type | Métrique |
|---|---|---|
| Budget dépensé | Scorecard | `Coût` |
| Coût par demande | Scorecard | `Coût / conv.` |
| Clics sur annonces | Scorecard | `Clics` |

`Coût / conv.` n'existe que si l'action de conversion du point 3 est en
place. C'est la raison pour laquelle ce point vient avant.

**Ligne 3, d'où viennent les visiteurs (GA4)**

Graphique à barres horizontales. Dimension `Groupe de canaux par défaut de
la session`, métrique `Utilisateurs actifs`, tri décroissant, 5 lignes.

**Ligne 4, quel van intéresse (GA4)**

Tableau. Dimension : paramètre personnalisé `section`, métrique `Nombre
d'événements`, filtre `Nom de l'événement` égal à `section_vue`.

Le paramètre `section` doit d'abord être déclaré dans GA4 → Admin →
**Définitions personnalisées** → Créer une dimension personnalisée, portée
Événement, paramètre `section`. Sans ça il n'apparaît pas dans Looker
Studio. Idem pour `vehicule` et `forfait` si tu veux les exploiter.

Attention, les dimensions personnalisées ne sont **pas rétroactives** :
elles ne collectent qu'à partir de leur création.

#### Rendre le tout lisible sur téléphone

- Thème et mise en page → Largeur du canevas : choisir un format portrait,
  par exemple 360 x 900, plutôt que le paysage par défaut
- Un seul bloc par ligne en dessous de 400 px de large
- Nommer les blocs en français courant : « Demandes de réservation », pas
  `demande_reservation`

#### Donner l'accès à Romain

Partager → ajouter son adresse en **Lecteur**. Préférer l'invitation
nominative au lien public : le tableau de bord expose le budget publicitaire
et le chiffre d'affaires potentiel.

Sur son téléphone, il ouvre le lien dans Chrome ou Safari puis « Ajouter à
l'écran d'accueil ». L'icône se comporte comme une application.

## Ce que Romain peut regarder dans GA4 lui-même

- **Rapports → Acquisition → Vue d'ensemble** : combien de visiteurs, et
  d'où ils viennent
- **Rapports → Engagement → Événements** : les clics et les demandes
- **Temps réel** : utile pour vérifier que tout fonctionne

Les données se stabilisent en 24 à 48 h.

## Revenir en arrière sur le consentement

Pour repasser à un modèle strict (rien avant acceptation explicite), dans le
bloc `<head>` des 3 pages : mettre les 4 signaux `ad_storage`,
`ad_user_data`, `ad_personalization` et `analytics_storage` à `'denied'` par
défaut, ajouter `wait_for_update:500`, et ne les passer à `granted` que
depuis `acceptCookies(true)`. Le reste du câblage ne bouge pas.
