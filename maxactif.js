// ============================================
// PAGE MAX ACTIF — CONFIGURATION
// ============================================

// Couleurs (reprises des variables CSS de style.css)
const COULEURS_MA = {
  actif:        "#9C0C35",   // rouge MAX ACTIF (logo officiel SNCF)
  actifPlus:    "#c4466b",   // rouge clair pour MAX ACTIF+
  miseEnAvant:  "#003189",   // bleu SNCF du site, pour la ville suivie
  fondJauge:    "#e6e6e6",
  // Jauge tricolore (indice de service) : trois tiers rouge / jaune / vert, de la moins à la plus intéressante
  jaugeTiers:   ["#d9534f", "#f0c419", "#3aa655"],
  aiguille:     "#333",
  grille:       "rgba(0, 0, 0, 0.06)"
};

// Villes proposées dans le menu « Focus sur une ville » (nom de la gare de province).
// La ville choisie est aussi mise en avant (en bleu) dans les graphiques.
const VILLES_FOCUS = [
  { gare: "Montbard",                   libelle: "Montbard",                     court: "Montbard" },
  { gare: "Dijon Ville",                libelle: "Dijon",                        court: "Dijon" },
  { gare: "Besançon Franche-Comté TGV", libelle: "Besançon (Franche-Comté TGV)", court: "Besançon" }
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

// Rythme de déplacement de la personne (curseur « Allers-retours par semaine »)
// Semaines de déplacement par an : 52 semaines moins 5 semaines de congés
const SEMAINES_DEPLACEMENT_PAR_AN = 47;
const PAS_ALLERS_RETOURS = 0.5;

// Nombre maximal d'A/R par semaine, au pas de 0,5, sans dépasser le quota annuel de réservations
// (1 A/R = 2 réservations) : 2,5 pour MAX ACTIF (250), 4,5 pour MAX ACTIF+ (450)
function maxAllersRetours(abo) {
  const max = DONNEES_MAX_ACTIF.quota[abo] / (2 * SEMAINES_DEPLACEMENT_PAR_AN);
  return Math.floor(max / PAS_ALLERS_RETOURS) * PAS_ALLERS_RETOURS;
}

// Trajets (allers simples) par an pour un nombre d'A/R par semaine
const trajetsParAn = ar => ar * 2 * SEMAINES_DEPLACEMENT_PAR_AN;

const etatMA = {
  abonnement: "actif",            // "actif" | "actifPlus"
  gare: "toutes",                 // "toutes" | nom complet de la gare parisienne
  ville: VILLES_FOCUS[0].gare,    // ville du focus, mise en avant dans les graphiques
  tri: { cle: "gareParis", sens: 1 },
  // A/R par semaine, mémorisé pour chaque abonnement (par défaut : le maximum autorisé)
  allersRetours: { actif: maxAllersRetours("actif"), actifPlus: maxAllersRetours("actifPlus") }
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
    // Indice de service : km de trajet × trains directs par jour (A+R), pour 1 € d'abonnement mensuel
    indiceService: l.distanceKm * trainsJour / prix,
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
    // Étiquette au-dessus de la zone des barres, centrée sur le trait (sans déborder)
    const largeur = ctx.measureText(opt.texte).width;
    const xTexte = Math.min(Math.max(x - largeur / 2, chartArea.left), chartArea.right - largeur);
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(opt.texte, xTexte, chartArea.top - 4);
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
      layout: { padding: { top: 22 } },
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


// ============================================
// FOCUS SUR UNE VILLE
// ============================================

// Indicateurs du focus : sens = 1 si une valeur basse est meilleure, -1 sinon
const INDICATEURS_FOCUS = [
  { cle: "prixKm",    sens: 1,  format: v => `${formatEuros(v, 2)} / km`,      titre: "Prix au km" },
  { cle: "prixTrain", sens: 1,  format: v => `${formatEuros(v, 1)} / train`,   titre: "Prix par train quotidien" },
  { cle: "service",   sens: -1, format: v => `${formatNombre(v, 1)} km·train / jour pour 1 €`, titre: "Indice de service", tricolore: true }  // jauge rouge/jaune/vert avec aiguille
];

const valeurIndicateur = (l, cle) => (cle === "service" ? l.indiceService : l[cle]);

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

// Aiguille des jauges tricolores : part 0 = à gauche (rouge), 1 = à droite (vert)
const pluginAiguille = {
  id: "aiguille",
  afterDatasetsDraw(chart) {
    const opt = chart.options.plugins.aiguille;
    if (!opt || opt.part === undefined) return;
    const arc = chart.getDatasetMeta(0).data[0];
    if (!arc) return;
    const { x, y, innerRadius, outerRadius } = arc;
    const angle = Math.PI * (1 + Math.min(Math.max(opt.part, 0), 1));
    const debut = innerRadius * 0.55;        // laisse libre le pourcentage écrit au centre
    const fin = outerRadius + 3;
    const largeur = 4;
    const pt = (r, decalage) => [
      x + r * Math.cos(angle) + decalage * Math.cos(angle + Math.PI / 2),
      y + r * Math.sin(angle) + decalage * Math.sin(angle + Math.PI / 2)
    ];
    const { ctx } = chart;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...pt(debut, -largeur));
    ctx.lineTo(...pt(fin, 0));
    ctx.lineTo(...pt(debut, largeur));
    ctx.closePath();
    ctx.fillStyle = COULEURS_MA.aiguille;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
};

function dessinerJauge(cle, part, couleur, tricolore = false) {
  const config = {
    type: "doughnut",
    data: {
      datasets: [{
        data: tricolore ? [100 / 3, 100 / 3, 100 / 3] : [part * 100, 100 - part * 100],
        backgroundColor: tricolore ? COULEURS_MA.jaugeTiers : [couleur, COULEURS_MA.fondJauge],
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
        texteJauge: { texte: `${Math.round(part * 100)} %` },
        aiguille: tricolore ? { part } : undefined
      }
    },
    plugins: tricolore ? [pluginTexteJauge, pluginAiguille] : [pluginTexteJauge]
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

  // Jauges + rangs (bleues, sauf l'indice de service : tricolore avec aiguille)
  for (const ind of INDICATEURS_FOCUS) {
    const cTout = classement(ville, toutes, ind);
    const cGdl = classement(ville, garesDeLyon, ind);
    dessinerJauge(ind.cle, cTout.part, COULEURS_MA.miseEnAvant, ind.tricolore);
    document.getElementById(`valeur-${ind.cle}`).textContent = ind.format(valeurIndicateur(ville, ind.cle));
    document.getElementById(`rangs-${ind.cle}`).textContent =
      `${cTout.rang}ᵉ sur ${cTout.total} toutes gares · ${cGdl.rang}ᵉ sur ${cGdl.total} gare de Lyon`;
  }

  // Comparaison aux moyennes
  const moy = (groupe, f) => moyenne(groupe.map(f).filter(v => v !== null));
  const comparer = (titre, f, format) => blocComparaison(titre, [
    { nom: choix.court, valeur: f(ville), ville: true },
    { nom: "Moy. gare de Lyon", valeur: moy(garesDeLyon, f) },
    { nom: "Moy. toutes liaisons", valeur: moy(toutes, f) }
  ], format);

  document.getElementById("comparaison-moyennes").innerHTML = [
    comparer("Prix mensuel", l => l.prixMois, v => formatEuros(v)),
    comparer("Distance", l => l.distanceKm, v => `${formatNombre(v, 0)} km`),
    comparer("Trains par jour (A+R)", l => l.trainsJour, v => formatNombre(v))
  ].join("");

  // Chiffres clés
  const items = [
    `<strong>${formatEuros(ville.prixMois)}</strong> par mois, soit <strong>${formatEuros(ville.prixMois * 12)}</strong> par an`,
    `<strong>${formatNombre(ville.trainsAller)}</strong> trains directs par jour depuis Paris, <strong>${formatNombre(ville.trainsRetour)}</strong> vers Paris (${abo === "actif" ? "lundi-jeudi" : "moyenne sur 7 jours"})`
  ];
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
        allerActif: l.trains.actif.aller,
        retourActif: l.trains.actif.retour,
        prixTrainActif: parTrain("actif"),
        prixActifPlus: l.prix.actifPlus,
        allerActifPlus: l.trains.actifPlus.aller,
        retourActifPlus: l.trains.actifPlus.retour,
        prixTrainActifPlus: parTrain("actifPlus"),
        note: l.note || null,
        miseEnAvant: l.gare === etatMA.ville
      };
    });
}

const COLONNES_TABLEAU = [
  { cle: "gareParis" }, { cle: "gare" },
  { cle: "distanceKm", f: v => formatNombre(v, 0) },
  { cle: "prixActif", f: v => formatEuros(v), vide: "non proposé" },
  { cle: "allerActif", f: v => formatNombre(v, 2) },
  { cle: "retourActif", f: v => formatNombre(v, 2) },
  { cle: "prixTrainActif", f: v => formatEuros(v, 1) },
  { cle: "prixActifPlus", f: v => formatEuros(v), vide: "non proposé" },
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

  // Renvois numérotés vers les notes affichées sous le tableau (ex. gare sans TGV direct)
  const notes = [];
  lignes.forEach(l => { if (l.note && !notes.includes(l.note)) notes.push(l.note); });

  document.querySelector("#tableau-donnees tbody").innerHTML = lignes.map(l => `
      <tr${l.miseEnAvant ? ' class="ligne-ville"' : ""}>${COLONNES_TABLEAU.map(c => {
        const v = l[c.cle];
        if (v === null && c.vide) return `<td class="num non-propose">${echapperHTML(c.vide)}</td>`;
        const texte = v === null ? "—" : (c.f ? c.f(v) : v);
        const renvoi = c.cle === "gare" && l.note ? `<sup class="renvoi">${notes.indexOf(l.note) + 1}</sup>` : "";
        return `<td${c.f ? ' class="num"' : ""}>${echapperHTML(texte)}${renvoi}</td>`;
      }).join("")}</tr>`).join("");

  document.getElementById("notes-tableau").innerHTML = notes
    .map((n, i) => `<li><sup>${i + 1}</sup> ${echapperHTML(n)}</li>`).join("");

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
    "MAX ACTIF+ €/mois", "MAX ACTIF+ trains/j depuis Paris (7 j)", "MAX ACTIF+ trains/j vers Paris (7 j)", "MAX ACTIF+ €/train quotidien", "Remarque"];
  const cellule = v => (v === null ? "" : typeof v === "number" ? String(Math.round(v * 100) / 100).replace(".", ",") : `"${String(v).replace(/"/g, '""')}"`);
  const lignes = DONNEES_MAX_ACTIF.liaisons.map(l => {
    const parTrain = abo => {
      const n = l.trains[abo].aller + l.trains[abo].retour;
      return l.prix[abo] !== null && n > 0 ? l.prix[abo] / n : null;
    };
    const prix = v => (v === null ? "non proposé" : v);
    return [l.gareParis, l.gare, l.distanceKm,
      prix(l.prix.actif), l.trains.actif.aller, l.trains.actif.retour, parTrain("actif"),
      prix(l.prix.actifPlus), l.trains.actifPlus.aller, l.trains.actifPlus.retour, parTrain("actifPlus"),
      l.note || null].map(cellule).join(";");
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

  dessinerTableau();
  mettreAJourOutilAllersRetours();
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

// Outil « A/R par semaine » : prix par trajet de la ville du focus au rythme choisi.
// Indépendant du reste de la page : bouger le curseur ne redessine que cet encadré.
function mettreAJourOutilAllersRetours() {
  const abo = etatMA.abonnement;
  const max = maxAllersRetours(abo);
  const valeur = Math.min(etatMA.allersRetours[abo], max);
  etatMA.allersRetours[abo] = valeur;
  const curseur = document.getElementById("curseur-ar");
  curseur.min = PAS_ALLERS_RETOURS;
  curseur.max = max;
  curseur.step = PAS_ALLERS_RETOURS;
  curseur.value = valeur;
  document.getElementById("valeur-ar").textContent = formatNombre(valeur);

  const choix = VILLES_FOCUS.find(v => v.gare === etatMA.ville);
  const liaison = DONNEES_MAX_ACTIF.liaisons.find(l => l.gare === etatMA.ville && l.gareParis === GARE_REFERENCE_FOCUS);
  const prixMois = liaison ? liaison.prix[abo] : null;
  const trajets = trajetsParAn(valeur);
  document.getElementById("prix-trajet-ar").innerHTML = prixMois === null
    ? `${echapperHTML(choix.court)} : non proposé en ${NOMS_ABONNEMENT[abo]}`
    // abonnement payé 12 mois, réparti sur les trajets effectués dans l'année
    : `<strong>${formatEuros(prixMois * 12 / trajets, 2)}</strong> par trajet · ${echapperHTML(choix.court)} ↔ Paris Gare de Lyon`;
  document.getElementById("detail-ar").textContent =
    `${formatNombre(trajets, 0)} trajets par an sur les ${DONNEES_MAX_ACTIF.quota[abo]} autorisés · maximum ${formatNombre(max)} A/R par semaine`;
}

function changerAllersRetours(valeur) {
  etatMA.allersRetours[etatMA.abonnement] = Number(valeur);
  mettreAJourOutilAllersRetours();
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
