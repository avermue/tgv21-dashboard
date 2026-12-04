// ============================================
// PAGE MAX ACTIF — CONFIGURATION
// ============================================

// Couleurs (reprises des variables CSS de style.css)
const COULEURS_MA = {
  actif:        "#9C0C35",   // rouge MAX ACTIF (logo officiel SNCF)
  actifPlus:    "#c4466b",   // rouge clair pour MAX ACTIF+
  miseEnAvant:  "#003189",   // bleu SNCF du site, pour la ville suivie
  fondJauge:    "#e6e6e6",
  grille:       "rgba(0, 0, 0, 0.06)"
};

// Villes proposées dans le menu « Focus sur une ville » (nom de la gare de province).
// La ville choisie est aussi mise en avant (en bleu) dans les graphiques.
const VILLES_FOCUS = [
  { gare: "Montbard",                   libelle: "Montbard" },
  { gare: "Dijon Ville",                libelle: "Dijon" },
  { gare: "Besançon Franche-Comté TGV", libelle: "Besançon (Franche-Comté TGV)" }
];

// Gare parisienne servant de référence dans le focus (toutes les villes du menu y arrivent)
const GARE_REFERENCE_FOCUS = "Paris Gare de Lyon";

const NOMS_ABONNEMENT = { actif: "MAX ACTIF", actifPlus: "MAX ACTIF+" };

// Libellés courts des gares parisiennes (pour les étiquettes des graphiques)
const GARES_PARIS_COURTES = {
  "Paris Gare de Lyon": "Paris GdL",
  "Paris Nord":         "Paris Nord",
  "Paris Est":          "Paris Est",
  "Paris Montparnasse": "Paris Mtp"
};

const etatMA = {
  abonnement: "actif",            // "actif" | "actifPlus"
  gare: "toutes",                 // "toutes" | nom complet de la gare parisienne
  ville: VILLES_FOCUS[0].gare,    // ville du focus, mise en avant dans les graphiques
  tri: { cle: "gareParis", sens: 1 }
};

const graphiquesMA = {};


// ============================================
// DONNÉES DÉRIVÉES
// ============================================

// Calcule les indicateurs d'une liaison pour un abonnement donné
function indicateurs(l, abo) {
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
    miseEnAvant: l.gare === etatMA.ville
  };
}

// Liaisons proposées pour l'abonnement choisi (toutes gares parisiennes)
function liaisonsAbonnement(abo = etatMA.abonnement) {
  return DONNEES_MAX_ACTIF.liaisons
    .filter(l => l.prix[abo] !== null)
    .map(l => indicateurs(l, abo));
}

// Liaisons visibles dans les graphiques (abonnement + filtre de gare)
function liaisonsVisibles() {
  return liaisonsAbonnement()
    .filter(l => etatMA.gare === "toutes" || l.gareParis === etatMA.gare);
}

function formatEuros(v, decimales = 0) {
  return v.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales }) + " €";
}

function formatNombre(v, decimales = 1) {
  return v.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: decimales });
}

function moyenne(valeurs) {
  return valeurs.length ? valeurs.reduce((a, b) => a + b, 0) / valeurs.length : null;
}

function echapperHTML(texte) {
  return String(texte).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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

// Ajuste la hauteur du conteneur au nombre de barres (barres horizontales)
function ajusterHauteur(idWrap, nbBarres) {
  const wrap = document.getElementById(idWrap);
  wrap.style.height = `${Math.max(220, nbBarres * 15 + 70)}px`;
}

// Trait vertical pointillé à la moyenne (options.plugins.ligneMoyenne.valeur)
const pluginLigneMoyenne = {
  id: "ligneMoyenne",
  afterDatasetsDraw(chart) {
    const opt = chart.options.plugins.ligneMoyenne;
    if (!opt || opt.valeur === null || opt.valeur === undefined) return;
    const { ctx, chartArea, scales } = chart;
    const x = scales.x.getPixelForValue(opt.valeur);
    ctx.save();
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#333";
    ctx.font = "600 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(opt.texte, x + 4, chartArea.top + 2);
    ctx.restore();
  }
};

/**
 * Histogramme horizontal trié du moins intéressant (en haut) au plus intéressant (en bas).
 * @param cle       identifiant du graphique (prixKm, prixTrain)
 * @param valeur    fonction ligne → valeur affichée (null = ligne exclue)
 * @param axeX      titre de l'axe des valeurs
 * @param formatVal formatage de la valeur dans l'infobulle
 */
function dessinerHistogramme(cle, valeur, axeX, formatVal) {
  const lignes = liaisonsVisibles()
    .filter(l => valeur(l) !== null)
    .sort((a, b) => valeur(b) - valeur(a));   // valeur haute = moins intéressant = en haut
  const base = COULEURS_MA[etatMA.abonnement];
  const moy = moyenne(lignes.map(valeur));

  ajusterHauteur(`wrap-${cle}`, lignes.length);
  ecrireConstat(cle, lignes, valeur, formatVal);

  const config = {
    type: "bar",
    data: {
      labels: lignes.map(l => l.libelle),
      datasets: [{
        label: axeX,
        data: lignes.map(valeur),
        backgroundColor: lignes.map(l => (l.miseEnAvant ? COULEURS_MA.miseEnAvant : base)),
        borderRadius: 2,
        barPercentage: 0.85,
        categoryPercentage: 0.95
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      layout: { padding: { top: 16 } },
      plugins: {
        legend: { display: false },
        ligneMoyenne: { valeur: moy, texte: `moyenne ${formatVal(moy)}` },
        tooltip: {
          callbacks: {
            title: items => lignes[items[0].dataIndex].gare + " ↔ " + lignes[items[0].dataIndex].gareParis,
            label: item => formatVal(item.raw),
            afterLabel: item => detailCommun(lignes[item.dataIndex])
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
            font: ctx => ({ size: 10, weight: lignes[ctx.index] && lignes[ctx.index].miseEnAvant ? "bold" : "normal" }),
            color: ctx => (lignes[ctx.index] && lignes[ctx.index].miseEnAvant ? COULEURS_MA.miseEnAvant : "#333")
          },
          grid: { display: false }
        }
      }
    },
    plugins: [pluginFondBlanc, pluginLigneMoyenne]
  };

  if (graphiquesMA[cle]) graphiquesMA[cle].destroy();
  graphiquesMA[cle] = new Chart(document.getElementById(`graph-${cle}`), config);
}

// Phrase de constat : écart entre extrêmes et place de la ville choisie
function ecrireConstat(cle, lignes, valeur, formatVal) {
  const zone = document.getElementById(`constat-${cle}`);
  if (lignes.length < 2) { zone.textContent = ""; return; }
  const pire = lignes[0];
  const meilleure = lignes[lignes.length - 1];
  const rapport = valeur(pire) / valeur(meilleure);
  let html = `De <strong>${echapperHTML(formatVal(valeur(meilleure)))}</strong> (${echapperHTML(meilleure.gare)}) à `
    + `<strong>${echapperHTML(formatVal(valeur(pire)))}</strong> (${echapperHTML(pire.gare)}) : `
    + `<strong>${formatNombre(rapport, 1)} fois plus cher</strong>.`;
  const iVille = lignes.findIndex(l => l.miseEnAvant);
  if (iVille >= 0) {
    const v = lignes[iVille];
    const rang = lignes.length - iVille;   // 1 = la plus intéressante
    const r = valeur(v) / valeur(meilleure);
    const comparaison = rang === 1 ? "la liaison la moins chère"
      : r >= 2 ? `${formatNombre(r, 1)} fois le prix de la liaison la moins chère`
      : `${formatNombre((r - 1) * 100, 0)} % de plus que la liaison la moins chère`;
    html += ` <span class="constat-ville">${echapperHTML(v.gare)} : ${rang}ᵉ sur ${lignes.length}`
      + (rang === lignes.length ? " (la plus chère)" : "")
      + `, ${comparaison}.</span>`;
  }
  zone.innerHTML = html;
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
  const ville = VILLES_FOCUS.find(v => v.gare === etatMA.ville);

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
          label: ville ? ville.libelle : etatMA.ville,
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


// ============================================
// FOCUS SUR UNE VILLE
// ============================================

// Indicateurs du focus : sens = 1 si une valeur basse est meilleure, -1 sinon
const INDICATEURS_FOCUS = [
  { cle: "prixKm",    sens: 1,  format: v => `${formatEuros(v, 2)} / km`,      titre: "Prix au km" },
  { cle: "prixTrain", sens: 1,  format: v => `${formatEuros(v, 1)} / train`,   titre: "Prix par train quotidien" },
  { cle: "trains",    sens: -1, format: v => `${formatNombre(v)} trains / jour`, titre: "Trains par jour (A+R)" }
];

const valeurIndicateur = (l, cle) => (cle === "trains" ? l.trainsJour : l[cle]);

// Rang (1 = meilleur) et part des autres liaisons devancées
function classement(ville, groupe, ind) {
  const valides = groupe.filter(l => valeurIndicateur(l, ind.cle) !== null);
  const v = valeurIndicateur(ville, ind.cle);
  const meilleures = valides.filter(l => ind.sens * valeurIndicateur(l, ind.cle) < ind.sens * v).length;
  const devancees = valides.filter(l => ind.sens * valeurIndicateur(l, ind.cle) > ind.sens * v).length;
  return {
    rang: meilleures + 1,
    total: valides.length,
    part: valides.length > 1 ? devancees / (valides.length - 1) : 1
  };
}

// Texte au centre des jauges
const pluginTexteJauge = {
  id: "texteJauge",
  afterDraw(chart) {
    const texte = chart.options.plugins.texteJauge && chart.options.plugins.texteJauge.texte;
    if (!texte) return;
    const { ctx, chartArea } = chart;
    ctx.save();
    ctx.fillStyle = "#333";
    ctx.font = "700 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(texte, (chartArea.left + chartArea.right) / 2, chartArea.bottom - 4);
    ctx.restore();
  }
};

function dessinerJauge(cle, part, couleur) {
  const config = {
    type: "doughnut",
    data: {
      datasets: [{
        data: [part * 100, 100 - part * 100],
        backgroundColor: [couleur, COULEURS_MA.fondJauge],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      rotation: -90,
      circumference: 180,
      cutout: "68%",
      animation: { duration: 300 },
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
        texteJauge: { texte: `${Math.round(part * 100)} %` }
      }
    },
    plugins: [pluginTexteJauge]
  };
  if (graphiquesMA[`jauge-${cle}`]) graphiquesMA[`jauge-${cle}`].destroy();
  graphiquesMA[`jauge-${cle}`] = new Chart(document.getElementById(`jauge-${cle}`), config);
}

// Barres HTML « ville / moyenne Gare de Lyon / moyenne toutes liaisons »
function blocComparaison(titre, lignes, format) {
  const max = Math.max(...lignes.map(l => l.valeur));
  const rangees = lignes.map(l => `
      <div class="barre-comparaison${l.ville ? " barre-ville" : ""}">
        <span class="etiquette-barre">${echapperHTML(l.nom)}</span>
        <span class="piste-barre"><span class="remplissage-barre" style="width:${(l.valeur / max * 100).toFixed(1)}%"></span></span>
        <span class="valeur-barre">${echapperHTML(format(l.valeur))}</span>
      </div>`).join("");
  return `<div class="bloc-comparaison"><h4>${echapperHTML(titre)}</h4>${rangees}</div>`;
}

function dessinerFocus() {
  const abo = etatMA.abonnement;
  const toutes = liaisonsAbonnement(abo);
  const garesDeLyon = toutes.filter(l => l.gareParis === GARE_REFERENCE_FOCUS);
  const choix = VILLES_FOCUS.find(v => v.gare === etatMA.ville);
  const ville = toutes.find(l => l.gare === etatMA.ville && l.gareParis === GARE_REFERENCE_FOCUS);

  document.getElementById("sous-titre-focus").textContent = ville
    ? `${choix.libelle} ↔ ${GARE_REFERENCE_FOCUS}, ${NOMS_ABONNEMENT[abo]} : comparée aux ${garesDeLyon.length} liaisons de la gare de Lyon et aux ${toutes.length} liaisons de toutes les gares parisiennes`
    : `${choix.libelle} : liaison non proposée en ${NOMS_ABONNEMENT[abo]}`;
  if (!ville) return;

  const couleur = COULEURS_MA.miseEnAvant;

  // Jauges + rangs
  for (const ind of INDICATEURS_FOCUS) {
    const cTout = classement(ville, toutes, ind);
    const cGdl = classement(ville, garesDeLyon, ind);
    dessinerJauge(ind.cle, cTout.part, couleur);
    document.getElementById(`valeur-${ind.cle}`).textContent = ind.format(valeurIndicateur(ville, ind.cle));
    document.getElementById(`rangs-${ind.cle}`).textContent =
      `${cTout.rang}ᵉ sur ${cTout.total} toutes gares · ${cGdl.rang}ᵉ sur ${cGdl.total} gare de Lyon`;
  }

  // Comparaison aux moyennes
  const moy = (groupe, f) => moyenne(groupe.map(f).filter(v => v !== null));
  const comparer = (titre, f, format) => blocComparaison(titre, [
    { nom: choix.libelle, valeur: f(ville), ville: true },
    { nom: "Moyenne gare de Lyon", valeur: moy(garesDeLyon, f) },
    { nom: "Moyenne toutes liaisons", valeur: moy(toutes, f) }
  ], format);

  document.getElementById("comparaison-moyennes").innerHTML = [
    comparer("Prix mensuel", l => l.prixMois, v => formatEuros(v)),
    comparer("Distance", l => l.distanceKm, v => `${formatNombre(v, 0)} km`),
    comparer("Prix au km", l => l.prixKm, v => formatEuros(v, 2)),
    comparer("Trains par jour (A+R)", l => l.trainsJour, v => formatNombre(v))
  ].join("");

  // Chiffres clés
  const autre = abo === "actif" ? "actifPlus" : "actif";
  const prixActif = ville.prix.actif;
  const prixPlus = ville.prix.actifPlus;
  const moyGdl = moy(garesDeLyon, l => l.prixMois);
  const ecartGdl = (ville.prixMois - moyGdl) / moyGdl * 100;
  const items = [
    `<strong>${formatEuros(ville.prixMois)}</strong> par mois, soit <strong>${formatEuros(ville.prixMois * 12)}</strong> par an`,
    `<strong>${formatEuros(ville.prixTrajet, 2)}</strong> par trajet si les ${DONNEES_MAX_ACTIF.quota[abo]} réservations annuelles sont utilisées`,
    `<strong>${formatNombre(ville.trainsAller)}</strong> trains directs par jour depuis Paris, <strong>${formatNombre(ville.trainsRetour)}</strong> vers Paris (${abo === "actif" ? "lundi-jeudi" : "moyenne sur 7 jours"})`,
    `Prix ${ecartGdl >= 0 ? "supérieur" : "inférieur"} de <strong>${formatNombre(Math.abs(ecartGdl), 1)} %</strong> à la moyenne des liaisons de la gare de Lyon`
  ];
  if (prixActif !== null && prixPlus !== null) {
    const surcout = prixPlus - prixActif;
    items.push(`MAX ACTIF+ coûte <strong>${formatEuros(surcout)}</strong> de plus par mois que MAX ACTIF, soit <strong>${formatEuros(surcout * 12 / 200, 2)}</strong> par réservation supplémentaire (200 de plus par an, week-ends inclus)`);
  } else if (ville.prix[autre] === null) {
    items.push(`${NOMS_ABONNEMENT[autre]} n'est pas proposé sur cette liaison`);
  }
  if (ville.lyria) items.push("Comprend des TGV Lyria, acceptés avec l'abonnement");
  if (ville.noteDistance) items.push(echapperHTML(ville.noteDistance));
  document.getElementById("chiffres-cles").innerHTML = items.map(t => `<li>${t}</li>`).join("");
}

function construireMenuVilles() {
  const select = document.getElementById("select-ville");
  select.innerHTML = VILLES_FOCUS
    .map(v => `<option value="${echapperHTML(v.gare)}"${v.gare === etatMA.ville ? " selected" : ""}>${echapperHTML(v.libelle)}</option>`)
    .join("");
}

function changerVille(gare) {
  etatMA.ville = gare;
  dessinerTout();
}


// ============================================
// TABLEAU DES DONNÉES BRUTES
// ============================================

// Une ligne du tableau par liaison, avec les deux abonnements
function lignesTableau() {
  return DONNEES_MAX_ACTIF.liaisons
    .filter(l => etatMA.gare === "toutes" || l.gareParis === etatMA.gare)
    .map(l => {
      const parTrain = abo => {
        const n = l.trains[abo].aller + l.trains[abo].retour;
        return l.prix[abo] !== null && n > 0 ? l.prix[abo] / n : null;
      };
      return {
        gareParis: l.gareParis,
        gare: l.gare,
        distanceKm: l.distanceKm,
        prixActif: l.prix.actif,
        allerActif: l.prix.actif !== null ? l.trains.actif.aller : null,
        retourActif: l.prix.actif !== null ? l.trains.actif.retour : null,
        prixTrainActif: parTrain("actif"),
        prixActifPlus: l.prix.actifPlus,
        allerActifPlus: l.trains.actifPlus.aller,
        retourActifPlus: l.trains.actifPlus.retour,
        prixTrainActifPlus: parTrain("actifPlus"),
        miseEnAvant: l.gare === etatMA.ville
      };
    });
}

const COLONNES_TABLEAU = [
  { cle: "gareParis" }, { cle: "gare" },
  { cle: "distanceKm", f: v => formatNombre(v, 0) },
  { cle: "prixActif", f: v => formatEuros(v) },
  { cle: "allerActif", f: v => formatNombre(v, 2) },
  { cle: "retourActif", f: v => formatNombre(v, 2) },
  { cle: "prixTrainActif", f: v => formatEuros(v, 1) },
  { cle: "prixActifPlus", f: v => formatEuros(v) },
  { cle: "allerActifPlus", f: v => formatNombre(v, 2) },
  { cle: "retourActifPlus", f: v => formatNombre(v, 2) },
  { cle: "prixTrainActifPlus", f: v => formatEuros(v, 1) }
];

function dessinerTableau() {
  const { cle, sens } = etatMA.tri;
  const lignes = lignesTableau().sort((a, b) => {
    const va = a[cle], vb = b[cle];
    if (va === null && vb === null) return 0;
    if (va === null) return 1;            // valeurs absentes toujours en bas
    if (vb === null) return -1;
    return typeof va === "string" ? sens * va.localeCompare(vb, "fr") : sens * (va - vb);
  });

  document.querySelector("#tableau-donnees tbody").innerHTML = lignes.map(l => `
      <tr${l.miseEnAvant ? ' class="ligne-ville"' : ""}>${COLONNES_TABLEAU.map(c => {
        const v = l[c.cle];
        const texte = v === null ? "—" : (c.f ? c.f(v) : v);
        return `<td${c.f ? ' class="num"' : ""}>${echapperHTML(texte)}</td>`;
      }).join("")}</tr>`).join("");

  document.querySelectorAll("#tableau-donnees th[data-cle]").forEach(th => {
    th.classList.toggle("tri-croissant", th.dataset.cle === cle && sens === 1);
    th.classList.toggle("tri-decroissant", th.dataset.cle === cle && sens === -1);
  });
}

function initialiserTriTableau() {
  document.querySelectorAll("#tableau-donnees th[data-cle]").forEach(th => {
    th.addEventListener("click", () => {
      const cle = th.dataset.cle;
      etatMA.tri = { cle, sens: etatMA.tri.cle === cle ? -etatMA.tri.sens : 1 };
      dessinerTableau();
    });
  });
}

function telechargerCSV() {
  const entetes = ["Gare Paris", "Gare province", "Distance (km)",
    "MAX ACTIF €/mois", "MAX ACTIF trains/j depuis Paris (lun-jeu)", "MAX ACTIF trains/j vers Paris (lun-jeu)", "MAX ACTIF €/train quotidien",
    "MAX ACTIF+ €/mois", "MAX ACTIF+ trains/j depuis Paris (7 j)", "MAX ACTIF+ trains/j vers Paris (7 j)", "MAX ACTIF+ €/train quotidien"];
  const cellule = v => (v === null ? "" : typeof v === "number" ? String(Math.round(v * 100) / 100).replace(".", ",") : `"${String(v).replace(/"/g, '""')}"`);
  const lignes = DONNEES_MAX_ACTIF.liaisons.map(l => {
    const parTrain = abo => {
      const n = l.trains[abo].aller + l.trains[abo].retour;
      return l.prix[abo] !== null && n > 0 ? l.prix[abo] / n : null;
    };
    const actif = l.prix.actif !== null;
    return [l.gareParis, l.gare, l.distanceKm,
      l.prix.actif, actif ? l.trains.actif.aller : null, actif ? l.trains.actif.retour : null, parTrain("actif"),
      l.prix.actifPlus, l.trains.actifPlus.aller, l.trains.actifPlus.retour, parTrain("actifPlus")].map(cellule).join(";");
  });
  const contenu = "﻿" + [entetes.join(";"), ...lignes].join("\r\n");
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" }));
  lien.download = `max-actif-donnees-${DONNEES_MAX_ACTIF.dateReleve}.csv`;
  lien.click();
  URL.revokeObjectURL(lien.href);
}


// ============================================
// DESSIN GLOBAL, BOUTONS ET RÉSUMÉ
// ============================================

function dessinerTout() {
  const nom = NOMS_ABONNEMENT[etatMA.abonnement];

  dessinerFocus();

  dessinerHistogramme("prixKm", l => l.prixKm,
    `${nom} — € par mois et par km`, v => `${formatEuros(v, 2)} par km`);

  dessinerHistogramme("prixTrain", l => l.prixTrain,
    `${nom} — € par mois et par train quotidien`, v => `${formatEuros(v, 1)} par train quotidien`);

  dessinerNuage();
  dessinerTableau();
  mettreAJourResume();
  mettreAJourLegende();
}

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

function mettreAJourLegende() {
  const ville = VILLES_FOCUS.find(v => v.gare === etatMA.ville);
  document.getElementById("legende-mises-en-avant").textContent = ville ? ville.libelle : etatMA.ville;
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
  construireMenuVilles();
  construireBoutonsGares();
  initialiserTriTableau();
  dessinerTout();
}

initialiserPageMaxActif();
