// Page Montbard : affichage des villes masquées et export CSV du tableau.
// Les chiffres sont figés dans montbard.html (relevé daté), sans appel réseau.

(function () {
  const tableau = document.getElementById("tableau-montbard");
  const bouton = document.getElementById("btn-toutes-villes");
  const texteMasquees = document.getElementById("texte-masquees");
  let toutAfficher = false;

  bouton.addEventListener("click", () => {
    toutAfficher = !toutAfficher;
    tableau.querySelectorAll("tr.ligne-masquee").forEach(tr => { tr.hidden = !toutAfficher; });
    bouton.textContent = toutAfficher ? "Masquer les villes avec un seul TGV le soir" : "Afficher les 13 villes";
    bouton.setAttribute("aria-expanded", String(toutAfficher));
    texteMasquees.hidden = toutAfficher;
  });

  // Export CSV (séparateur « ; », toutes les lignes, masquées comprises)
  document.getElementById("btn-csv-montbard").addEventListener("click", () => {
    const cellule = el => {
      const texte = el.innerText.replace(/\s+/g, " ").trim();
      return /[;"\n]/.test(texte) ? `"${texte.replace(/"/g, '""')}"` : texte;
    };
    const lignes = [...tableau.querySelectorAll("tr")].map(tr => {
      const etaitMasquee = tr.hidden;
      tr.hidden = false;
      const ligne = [...tr.children].map(cellule).join(";");
      tr.hidden = etaitMasquee;
      return ligne;
    });
    const blob = new Blob(["﻿" + lignes.join("\n")], { type: "text/csv;charset=utf-8" });
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(blob);
    lien.download = "montbard-petites-villes.csv";
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    URL.revokeObjectURL(lien.href);
  });
})();
