# CLAUDE.md — Brief projet TGV 21 Dashboard

## Présentation

Tableau de bord de ponctualité des TGV sur deux liaisons personnelles :
- **Besançon Franche-Comté TGV ↔ Paris Lyon**
- **Mulhouse Ville ↔ Paris Lyon**

Projet statique (HTML / CSS / JS vanilla), sans framework, sans backend, sans données codées en dur. Tout est chargé en direct depuis l'API open data SNCF à chaque ouverture de la page.

Dépôt GitHub : https://github.com/avermue/tgv21-dashboard  
Répertoire local : `~/codium/tgv21-dashboard`

---

## Stack technique

- **HTML / CSS / JS vanilla** — aucun framework, aucun bundler
- **Chart.js 4.4.7** (CDN, version pinnée) — seule dépendance externe
- **API SNCF** : `https://data.sncf.com/api/explore/v2.1/catalog/datasets/regularite-mensuelle-tgv-aqst/records`
- Déploiement : fichiers statiques, testable en local avec `python3 -m http.server 8000`

---

## Structure des fichiers

```
tgv21-dashboard/
├── index.html   — structure HTML, boutons, canvas, pied de page
├── script.js    — chargement API, calculs, Chart.js, export JPG
├── style.css    — mise en page, responsive, variables CSS (communes aux deux pages)
├── maxactif.html        — page « Comparaison des abonnements Max Actif »
├── maxactif.js          — graphiques de la page Max Actif
├── maxactif-donnees.js  — relevé figé des prix, trains et distances (Max Actif)
├── montbard.html        — page « Montbard : la desserte TGV vers Paris » (chiffres figés dans le HTML)
├── montbard.js          — page Montbard : affichage des villes masquées, export CSV du tableau
├── images/montbard-frise.svg — frise journalière des TGV Montbard ↔ Paris (générée, statique)
├── images/montbard-carte.svg — carte des 13 petites villes à moins de 250 km (générée, statique)
└── CLAUDE.md    — ce fichier
```

---

## Architecture du code (script.js)

### Données

Quatre jeux de données chargés au démarrage, mis en cache dans l'objet `donnees` :
```
donnees["besancon-aller"]
donnees["besancon-retour"]
donnees["mulhouse-aller"]
donnees["mulhouse-retour"]
```

Champs SNCF utilisés par graphique :
| Graphique | Champ(s) |
|-----------|----------|
| G1 — Retard moyen | `retard_moyen_tous_trains_arrivee`, `nb_train_prevu` |
| G2 — % trains en retard | `nb_train_retard_arrivee`, `nb_train_prevu` |
| G3 — % retards < 15 min | `nb_train_retard_arrivee`, `nb_train_retard_sup_15`, `nb_train_prevu` |
| G4 — % retards > 60 min | `nb_train_retard_sup_60`, `nb_train_prevu` |

### Calculs

**G1 — Retard moyen**
- Liaison unique : valeur brute de `retard_moyen_tous_trains_arrivee`, clampée à 0
- Toutes liaisons : moyenne pondérée par `nb_train_prevu`

**G2 — % trains en retard**
- Liaison unique : `nb_train_retard_arrivee / nb_train_prevu × 100`
- Toutes liaisons : `Σ nb_train_retard_arrivee / Σ nb_train_prevu × 100`

**G3 — % retards légers < 15 min**
- Liaison unique : `(nb_train_retard_arrivee − nb_train_retard_sup_15) / nb_train_prevu × 100`
- Toutes liaisons : `Σ (nb_train_retard_arrivee − nb_train_retard_sup_15) / Σ nb_train_prevu × 100`
- Représente les trains en retard mais de moins de 15 minutes

**G4 — % retards graves > 60 min**
- Liaison unique : `nb_train_retard_sup_60 / nb_train_prevu × 100`
- Toutes liaisons : `Σ nb_train_retard_sup_60 / Σ nb_train_prevu × 100`

**Clamp à 0** : toutes les valeurs négatives (possibles dans les données SNCF brutes) sont ramenées à 0 avant affichage et avant agrégation.

**Régression linéaire** : affichée uniquement si R² ≥ 0,10. Calculée par moindres carrés sur les valeurs non-nulles.

### Fonctions clés

| Fonction | Rôle |
|----------|------|
| `chargerTout()` | Point d'entrée — charge les 4 jeux + métadonnées, puis lance les graphiques |
| `chargerToutesDonnees(liaison, sens)` | Pagination automatique de l'API (par tranches de 100) |
| `dessinerGraphique(numG, config)` | Fonction générique qui dessine n'importe lequel des 4 graphiques |
| `calculerValeursRetardMoyen(numG, mois, jeux)` | Calcul spécifique G1 |
| `calculerValeursPourcentage(numG, mois, jeux, extracteur)` | Calcul générique G2/G3/G4 — accepte un nom de champ (string) ou une fonction |
| `exporterGraphique(numG, nomFichier)` | Re-rend le graphique dans un canvas hors-écran 1600×800 pour export JPG propre |
| `mettreAJourFooterMetadata()` | Alimente les champs "dernière MAJ" et "dernière donnée" dans le footer |
| `yMaxGlobal(calculValeur)` | Calcule le yMax sur toutes les liaisons pour figer l'échelle Y |

---

## Comportement des boutons liaison

Chaque graphique a trois boutons : **Besançon**, **Mulhouse**, **Toutes liaisons**.

- Premier clic sur une ville → sens **aller** (ville → Paris), bouton bleu foncé `#003189`
- Deuxième clic sur la même ville → sens **retour** (Paris → ville), bouton bleu clair `#5a7fc1`
- Clic sur **Toutes liaisons** → agrégation des 4 séries, bouton bleu foncé

L'état de chaque graphique est stocké dans `etatGraphiques[numG] = { liaison, sens }`.

---

## Palette de couleurs (à conserver absolument)

```css
--bleu-principal: #003189;   /* SNCF bleu — boutons actifs, titres, header */
--bleu-clair:     #5a7fc1;   /* Bouton sens retour actif */
--gris-fond:      #f4f4f4;
--gris-discret:   #888;      /* Bouton export */
```

Toutes les couleurs sont déclarées en variables CSS dans `:root` dans `style.css`. Ne pas les modifier sans raison.

---

## Responsive

- **Desktop** : mise en page deux colonnes (colonne années à gauche, graphiques 2×2 à droite)
- **Mobile (≤ 768px)** : colonne années en barre horizontale en haut, graphiques empilés en 1 colonne, ratio canvas 4/3
- **Tablette (≤ 1100px)** : footer passe en colonnes simples
- Breakpoints dans `style.css`, section `RESPONSIVE`

---

## Export JPG

L'export re-rend le graphique dans un canvas hors-écran à **1600×800 px** (plus d'étirement/flou). Un encart coloré `#003189` avec le nom de la liaison est ajouté en haut à droite. Format paysage fixe, même sur mobile.

Polyfill `roundRect` inclus pour Safari < 16.

---

## Pied de page

Le footer contient des informations statiques (sources, méthodes de calcul, limites connues) et deux champs dynamiques remplis au chargement :
- `#info-derniere-maj` — date de dernière mise à jour de l'API SNCF
- `#info-derniere-donnee` — mois de la donnée la plus récente disponible

---

## Limites connues du dataset (important pour la lecture)

Le dataset SNCF `regularite-mensuelle-tgv-aqst` ne mesure **pas l'expérience voyageur** mais la ponctualité des sillons ferroviaires. Deux biais structurels connus :

1. **Trains supprimés non comptabilisés** : un train annulé n'apparaît ni dans les retards ni dans `nb_train_prevu`. Les pires incidents (suppressions massives) sont donc invisibles dans les statistiques.

2. **Trains remorqués non comptabilisés** : quand deux trains sont couplés (l'un remorquant l'autre en panne), seul le train remorqueur est enregistré à l'arrivée. Le train remorqué disparaît du comptage, même si tous les voyageurs à bord ont subi le retard. Exemple vécu : retard de 2h en mars 2026 sur Besançon → Paris, absent des statistiques (`nb_train_retard_sup_60 = 0` pour ce mois).

---

## Ce qui a déjà été fait (ne pas réintroduire)

- ✅ Aucune donnée fallback — tout vient de l'API en direct
- ✅ Correction du bug de scope sur `moisAffiches` dans les tooltips
- ✅ Export JPG haute résolution (re-render hors-écran, polices agrandies)
- ✅ Chart.js pinné en 4.4.7
- ✅ Polyfill `roundRect` pour vieux Safari
- ✅ Factorisation des 4 graphiques en un dispatcher générique
- ✅ Responsive mobile complet
- ✅ Footer avec sources, calculs détaillés, dates dynamiques

---

## Page Max Actif (maxactif.html)

Accessible par le bouton rouge **Max Actif** en haut à droite de `index.html` (retour par le bouton bleu **Ponctualité**).
Compare les abonnements MAX ACTIF et MAX ACTIF+ sur toutes les liaisons depuis et vers Paris (gares intra-muros).

### Exception à la règle « aucune donnée codée en dur »

Les prix MAX ACTIF ne sont publiés par aucune API ouverte : ils ont été relevés une fois (simulateur officiel
maxactif-tgvinoui.sncf) et figés dans `maxactif-donnees.js`, avec la date du relevé. La page affiche cette date
et le dit dans son pied de page. Pour mettre à jour : refaire le relevé et remplacer le fichier.

| Champ | Source |
|-------|--------|
| `prix.actif`, `prix.actifPlus` | Simulateur officiel, 2de classe, € TTC/mois, début de validité indiqué (`null` = non proposé) |
| `trains.actif` | Trains directs TGV INOUI + Lyria par jour, moyenne lundi-jeudi (GTFS SNCF, semaine type) |
| `trains.actifPlus` | Idem, moyenne sur 7 jours |
| `distanceKm` | Distance sur les voies (OpenRailRouting / OpenStreetMap), sauf `noteDistance` |

Exclus du comptage : OUIGO, TER, Intercités (accès dépendant des régions), ICE / TGV franco-allemands (non confirmés).

### Contenu de la page (de haut en bas)

- **Barre de sélection** : abonnement (MAX ACTIF / MAX ACTIF+) et filtre par gare parisienne, puis une phrase de résumé
- **Focus sur une ville** (constante `VILLES_FOCUS` : Montbard, Dijon, Besançon Franche-Comté TGV),
  comparée aux liaisons de `GARE_REFERENCE_FOCUS` (Paris Gare de Lyon) et à toutes les liaisons de l'abonnement :
  - à droite du titre, un encadré rouge regroupe le choix de la ville (`#select-ville`, met à jour toute la page) et un
    curseur « A/R par semaine » (pas de 0,5, valeur mémorisée par abonnement, défaut = maximum). Maximum = quota annuel /
    (2 × 47 semaines de déplacement), arrondi au 0,5 inférieur : 2,5 (MAX ACTIF) et 4,5 (MAX ACTIF+). Constantes
    `SEMAINES_DEPLACEMENT_PAR_AN` et `PAS_ALLERS_RETOURS`. Affiche juste en dessous le prix par trajet de la ville
    (↔ Paris Gare de Lyon). Bouger le curseur ne redessine que cet encadré (`mettreAJourOutilAllersRetours()`), jamais
    les graphiques. Sur mobile, l'encadré passe sous le titre, en pleine largeur
  - 3 jauges demi-cercle (prix au km, prix par train quotidien, indice de service) : part des autres liaisons devancées, rangs
  - indice de service = distance × trains par jour (A+R) / prix mensuel (km de train par jour pour 1 € d'abonnement)
  - barres côte à côte « ville / moyenne gare de Lyon / moyenne toutes liaisons » (prix, distance, trains/jour),
    avec à leur droite les chiffres clés (prix annuel, trains par sens, Lyria)
- **Histogrammes horizontaux** triés du moins intéressant (en haut) au plus intéressant (en bas) : prix au km, prix par
  train quotidien (A+R). Toutes les liaisons sont toujours affichées (le but est de montrer l'inégalité des tarifs),
  avec un trait pointillé à la moyenne (étiquette au-dessus des barres) et une phrase de constat (écart entre
  extrêmes, rang de la ville choisie)
- **Tableau des données brutes** (toutes les liaisons, les deux abonnements), triable par en-tête, export CSV
  - « non proposé » quand l'abonnement est absent du simulateur (les trains de la liaison restent comptés) ;
    le champ `note` d'une liaison (ex. Ruffec, aucun TGV direct) est affiché en renvoi numéroté sous le tableau
- La ville du focus est mise en avant en bleu dans les graphiques et le tableau

### Couleurs ajoutées (la palette bleue existante est inchangée)

```css
--rouge-max-actif:       #9C0C35;  /* rouge du logo officiel MAX ACTIF */
--rouge-max-actif-clair: #c4466b;  /* MAX ACTIF+ */
```
La mise en avant (ville du focus) utilise `--bleu-principal`. Exception : la jauge « indice de service » est tricolore (tiers rouge `#d9534f` / jaune `#f0c419` / vert `#3aa655`) avec une aiguille indiquant le niveau.

---

## Page Montbard (montbard.html)

Accessible par le bouton blanc **Montbard**, sous le premier bouton de l'en-tête de `index.html` et de `maxactif.html`
(boutons d'en-tête regroupés dans `<nav class="nav-entete">`, empilés à droite, côte à côte sur mobile).
Page destinée à une association d'usagers : elle ne mentionne pas l'abonnement MAX ACTIF, mais reste limitée aux
liaisons éligibles (relevé MAX ACTIF) et aux TGV INOUI + Lyria (pas de OUIGO).

### Exception à la règle « aucune donnée codée en dur »

Tout est figé (relevé daté, aucune API) : chiffres écrits dans `montbard.html`, frise et carte en SVG statiques dans `images/`.
Sources : GTFS SNCF (export du 3 décembre 2026, jour type mardi 12 janvier 2027), fichier « Lignes par type » de SNCF Réseau
(tracés et calcul des passages). Pour mettre à jour : recalculer et régénérer les deux SVG.

### Contenu (de haut en bas)

- **Frise** : deux voies (Montbard → Paris, Paris → Montbard), heures 5 h-24 h ; pastilles rouges = TGV qui s'arrêtent (étiquette : départ, arrivée, numéro de train),
  ronds gris = TGV qui traversent Montbard sans s'arrêter (heure de passage estimée, numéro de train et heure de départ de la gare d'origine au survol ; SVG intégré par `<object>` pour cela), plus long écart et
  « 2 h 26 sans arrêt de TGV » (16 h 52-19 h 18, retour après le travail)
- **Carte** des 13 petites villes à moins de 250 km (vol d'oiseau), tracés réels, pastille = trains/j (A+R, lun-jeu),
  Montbard en bleu ; à droite, deux cases sur toute la hauteur : attente le soir (2 h 26) et taux d'arrêt (24 %)
- **Mini tuile « Et le vendredi ? »** : Montbard identique au lundi-jeudi, renforts du vendredi ailleurs (Vendôme, Arras, Laval)
- **Données brutes** : villes avec au moins deux TGV le soir, triées par attente moyenne le soir (décroissante) ;
  colonnes attente matin / soir, distance, trains/j ; les villes à un seul TGV le soir sont masquées (bouton), export CSV

### Définitions

- Petites villes : gares éligibles à moins de 250 km de Paris, hors Lille, Reims, Le Mans, Tours, Calais, Dunkerque
- Attente moyenne : (dernier − premier départ) / (n − 1) ; matin = départs vers Paris 5 h-10 h, soir = départs de Paris 16 h-21 h
- Taux d'arrêt : TGV qui s'arrêtent / (TGV qui s'arrêtent + TGV qui passent) ; « passe » = chemin le plus rapide entre
  deux arrêts du train, sur le réseau SNCF Réseau, à moins de 250 m de la gare
