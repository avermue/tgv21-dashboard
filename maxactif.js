// ============================================
// PAGE MAX ACTIF — CONFIGURATION
// ============================================

// Couleurs (reprises des variables CSS de style.css)
const COULEURS_MA = {
  actif:        "#9C0C35",   // rouge MAX ACTIF (logo officiel SNCF)
  actifPlus:    "#c4466b",   // rouge clair pour MAX ACTIF+
  miseEnAvant:  "#003189",   // bleu SNCF du site, pour les liaisons suivies
  grille:       "rgba(0, 0, 0, 0.06)"
};

// Liaisons affichées dans une autre couleur (nom de la gare de province)
const LIAISONS_MISES_EN_AVANT = ["Montbard"];

const NOMS_ABONNEMENT = { actif: "MAX ACTIF", actifPlus: "MAX ACTIF+" };

// Libellés courts des gares parisiennes (pour les étiquettes des graphiques)
const GARES_PARIS_COURTES = {
  "Paris Gare de Lyon": "Paris GdL",
  "Paris Nord":         "Paris Nord",
  "Paris Est":          "Paris Est",
  "Paris Montparnasse": "Paris Mtp"
};

const etatMA = {
  abonnement: "actif",   // "actif" | "actifPlus"
  gare: "toutes"         // "toutes" | nom complet de la gare parisienne
};

const graphiquesMA = {};


// ============================================
// DONNÉES DÉRIVÉES
// ============================================

function liaisonsVisibles() {
  const abo = etatMA.abonnement;
  return DONNEES_MAX_ACTIF.liaisons
    .filter(l => l.prix[abo] !== null)
    .filter(l => etatMA.gare === "toutes" || l.gareParis === etatMA.gare)
    .map(l => {
      const t = l.trains[abo];
      const trainsJour = t.aller + t.retour;
      const prix = l.prix[abo];
      return {
        ...l,
        libelle: `${l.gare} · ${GARES_PARIS_COURTES[l.gareParis]}`,
        prixMois: prix,
        trainsAller: t.aller,
        trainsRetour: t.retour,
        trainsJour,
        prixKm: prix / l.distanceKm,
        prixTrain: trainsJour > 0 ? prix / trainsJour : null,
        prixTrajet: prix * 12 / DONNEES_MAX_ACTIF.quota[abo],
        miseEnAvant: LIAISONS_MISES_EN_AVANT.includes(l.gare)
      };
    });
}

function formatEuros(v, decimales = 0) {
  return v.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales }) + " €";
}

function formatNombre(v, decimales = 1) {
  return v.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: decimales });
}


// ============================================
// CONSTRUCTION DES GRAPHIQUES
// ============================================

// Fond blanc pour des exports JPG propres
const pluginFondBlanc = {
  id: "fondBlanc",
  beforeDraw(chart) {
    const ctx = chart.ctx;
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, chart.width, chart.height);
    ctx.restore();
  }
};

function couleursBarres(lignes) {
  const base = COULEURS_MA[etatMA.abonnement];
  return lignes.map(l => (l.miseEnAvant ? COULEURS_MA.miseEnAvant : base));
}

// Ajuste la hauteur du conteneur au nombre de barres (barres horizontales)
function ajusterHauteur(idWrap, nbBarres) {
  const wrap = document.getElementById(idWrap);
  wrap.style.height = `${Math.max(220, nbBarres * 22 + 70)}px`;
}

/**
 * Histogramme horizontal générique, trié du moins intéressant (en haut)
 * au plus intéressant (en bas).
 * @param cle       identifiant du graphique (prixKm, prixTrain, trains, prix)
 * @param valeur    fonction ligne → valeur affichée (null = ligne exclue)
 * @param ordre     "decroissant" si une valeur haute est moins intéressante
 * @param axeX      titre de l'axe des valeurs
 * @param formatVal formatage de la valeur dans l'infobulle
 * @param detail    fonction ligne → lignes supplémentaires d'infobulle
 */
function dessinerHistogramme(cle, valeur, ordre, axeX, formatVal, detail) {
  const lignes = liaisonsVisibles()
    .filter(l => valeur(l) !== null)
    .sort((a, b) => (ordre === "decroissant" ? valeur(b) - valeur(a) : valeur(a) - valeur(b)));

  ajusterHauteur(`wrap-${cle}`, lignes.length);

  const config = {
    type: "bar",
    data: {
      labels: lignes.map(l => l.libelle),
      datasets: [{
        label: axeX,
        data: lignes.map(valeur),
        backgroundColor: couleursBarres(lignes),
        borderRadius: 3,
        barPercentage: 0.8,
        categoryPercentage: 0.9
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: items => lignes[items[0].dataIndex].gare + " ↔ " + lignes[items[0].dataIndex].gareParis,
            label: item => formatVal(item.raw),
            afterLabel: item => detail(lignes[item.dataIndex])
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          title: { display: true, text: axeX },
          grid: { color: COULEURS_MA.grille }
        },
        y: {
          ticks: {
            autoSkip: false,
            font: { size: 11 },
            color: ctx => (lignes[ctx.index] && lignes[ctx.index].miseEnAvant ? COULEURS_MA.miseEnAvant : "#333")
          },
          grid: { display: false }
        }
      }
    },
    plugins: [pluginFondBlanc]
  };

  if (graphiquesMA[cle]) graphiquesMA[cle].destroy();
  graphiquesMA[cle] = new Chart(document.getElementById(`graph-${cle}`), config);
}

function detailCommun(l) {
  const lignes = [
    `Prix : ${formatEuros(l.prixMois)} / mois`,
    `Distance : ${formatNombre(l.distanceKm, 0)} km`,
    `Trains/jour : ${formatNombre(l.trainsAller)} depuis Paris, ${formatNombre(l.trainsRetour)} vers Paris`
  ];
  if (l.lyria) lignes.push("Comprend des TGV Lyria");
  if (l.noteDistance) lignes.push(l.noteDistance);
  if (l.note) lignes.push(l.note);
  return lignes;
}

function dessinerNuage() {
  const lignes = liaisonsVisibles();
  const base = COULEURS_MA[etatMA.abonnement];

  const point = l => ({ x: l.distanceKm, y: l.prixMois, ligne: l });
  const config = {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Liaisons",
          data: lignes.filter(l => !l.miseEnAvant).map(point),
          backgroundColor: base,
          pointRadius: 5,
          pointHoverRadius: 7
        },
        {
          label: LIAISONS_MISES_EN_AVANT.join(", "),
          data: lignes.filter(l => l.miseEnAvant).map(point),
          backgroundColor: COULEURS_MA.miseEnAvant,
          pointRadius: 7,
          pointHoverRadius: 9
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      plugins: {
        legend: { display: true, position: "bottom" },
        tooltip: {
          callbacks: {
            title: items => items[0].raw.ligne.gare + " ↔ " + items[0].raw.ligne.gareParis,
            label: item => `${formatNombre(item.raw.x, 0)} km · ${formatEuros(item.raw.y)} / mois`,
            afterLabel: item => `${formatEuros(item.raw.ligne.prixKm, 2)} par km`
          }
        }
      },
      scales: {
        x: { title: { display: true, text: "Distance parcourue (km)" }, grid: { color: COULEURS_MA.grille } },
        y: { title: { display: true, text: "Prix mensuel (€)" }, grid: { color: COULEURS_MA.grille } }
      }
    },
    plugins: [pluginFondBlanc]
  };

  if (graphiquesMA.nuage) graphiquesMA.nuage.destroy();
  graphiquesMA.nuage = new Chart(document.getElementById("graph-nuage"), config);
}

function dessinerTout() {
  const nom = NOMS_ABONNEMENT[etatMA.abonnement];

  dessinerHistogramme("prixKm", l => l.prixKm, "decroissant",
    `${nom} — € par mois et par km`, v => `${formatEuros(v, 2)} par km`, detailCommun);

  dessinerHistogramme("prixTrain", l => l.prixTrain, "decroissant",
    `${nom} — € par mois et par train quotidien`, v => `${formatEuros(v, 1)} par train quotidien`, detailCommun);

  dessinerHistogramme("trains", l => l.trainsJour, "croissant",
    `${nom} — trains directs par jour (aller + retour)`, v => `${formatNombre(v)} trains par jour`, detailCommun);

  dessinerHistogramme("prix", l => l.prixMois, "decroissant",
    `${nom} — € TTC par mois`, v => `${formatEuros(v)} / mois`,
    l => [`Soit ${formatEuros(l.prixTrajet, 2)} par trajet si les ${DONNEES_MAX_ACTIF.quota[etatMA.abonnement]} réservations annuelles sont utilisées`]
      .concat(detailCommun(l).slice(1)));

  dessinerNuage();
  mettreAJourResume();
}


// ============================================
// BOUTONS ET RÉSUMÉ
// ============================================

function changerAbonnement(abo) {
  etatMA.abonnement = abo;
  document.body.classList.toggle("abo-actif-plus", abo === "actifPlus");
  document.getElementById("titre-page").textContent =
    `🚄 Comparaison des abonnements ${NOMS_ABONNEMENT[abo]}`;
  for (const id of ["actif", "actifPlus"]) {
    document.getElementById(`abo-${id}`).classList.toggle("actif", id === abo);
  }
  construireBoutonsGares();
  dessinerTout();
}

function changerGare(gare) {
  etatMA.gare = gare;
  construireBoutonsGares();
  dessinerTout();
}

function construireBoutonsGares() {
  const conteneur = document.getElementById("boutons-gare");
  const abo = etatMA.abonnement;
  const gares = [...new Set(DONNEES_MAX_ACTIF.liaisons.map(l => l.gareParis))];
  conteneur.innerHTML = "";

  const ajouter = (valeur, texte, nb) => {
    const b = document.createElement("button");
    b.textContent = `${texte} (${nb})`;
    if (etatMA.gare === valeur) b.classList.add("actif");
    b.onclick = () => changerGare(valeur);
    conteneur.appendChild(b);
  };

  const total = DONNEES_MAX_ACTIF.liaisons.filter(l => l.prix[abo] !== null).length;
  ajouter("toutes", "Toutes", total);
  for (const g of gares) {
    const nb = DONNEES_MAX_ACTIF.liaisons.filter(l => l.gareParis === g && l.prix[abo] !== null).length;
    ajouter(g, g.replace("Paris ", ""), nb);
  }
}

function mettreAJourResume() {
  const abo = etatMA.abonnement;
  const lignes = liaisonsVisibles();
  const avecTrains = lignes.filter(l => l.prixTrain !== null);
  const meilleur = [...avecTrains].sort((a, b) => a.prixTrain - b.prixTrain)[0];
  const texteQuota = abo === "actif"
    ? "250 réservations par an, du lundi au jeudi ; trains comptés du lundi au jeudi."
    : "450 réservations par an, 7 jours sur 7 ; trains comptés en moyenne sur 7 jours.";
  let texte = `${NOMS_ABONNEMENT[abo]} : ${lignes.length} liaisons affichées. ${texteQuota}`;
  if (meilleur) {
    texte += ` Meilleur prix par train quotidien : ${meilleur.gare} ↔ ${meilleur.gareParis} (${formatEuros(meilleur.prixTrain, 1)}).`;
  }
  document.getElementById("resume-abonnement").textContent = texte;
}


// ============================================
// EXPORT JPG
// ============================================

function exporterGraphiqueMA(cle, nomFichier) {
  const chart = graphiquesMA[cle];
  if (!chart) return;
  const lien = document.createElement("a");
  lien.href = chart.toBase64Image("image/jpeg", 0.95);
  lien.download = `${nomFichier}-${etatMA.abonnement === "actif" ? "max-actif" : "max-actif-plus"}.jpg`;
  lien.click();
}


// ============================================
// DÉMARRAGE
// ============================================

function initialiserPageMaxActif() {
  const [a, m, j] = DONNEES_MAX_ACTIF.dateReleve.split("-").map(Number);
  document.getElementById("info-date-releve").textContent =
    new Date(a, m - 1, j).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  document.getElementById("info-debut-validite").textContent = DONNEES_MAX_ACTIF.debutValidite;
  document.getElementById("legende-mises-en-avant").textContent = LIAISONS_MISES_EN_AVANT.join(", ");
  construireBoutonsGares();
  dessinerTout();
}

initialiserPageMaxActif();
