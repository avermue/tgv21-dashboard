// ============================================
// DONNÉES MAX ACTIF / MAX ACTIF+ — INSTANTANÉ DATÉ
// ============================================
//
// Contrairement à la page de ponctualité (API SNCF en direct), ces données ne
// sont pas disponibles via une API ouverte : elles ont été relevées une fois
// puis figées ici. Voir CLAUDE.md, section « Page Max Actif », pour la méthode.
//
// - prix      : simulateur officiel maxactif-tgvinoui.sncf, 2de classe, € TTC/mois,
//               début de validité janvier 2027 (null = abonnement non proposé)
// - trains    : trains directs TGV INOUI + TGV Lyria par jour (GTFS SNCF, semaine
//               du 11 au 17 janvier 2027) ; actif = moyenne lundi-jeudi,
//               actifPlus = moyenne sur 7 jours ; aller = depuis Paris
// - distanceKm: distance sur les voies (OpenStreetMap / OpenRailRouting), sauf
//               mention contraire dans noteDistance

const DONNEES_MAX_ACTIF = {
  dateReleve: "2026-12-03",
  debutValidite: "janvier 2027",
  quota: { actif: 250, actifPlus: 450 },
  liaisons: [
    {"gareParis": "Paris Gare de Lyon", "gare": "Dijon Ville", "distanceKm": 286.5, "prix": {"actif": 415.0, "actifPlus": 647.0}, "trains": {"actif": {"aller": 14.0, "retour": 14.0}, "actifPlus": {"aller": 13.43, "retour": 13.14}}, "lyria": true},
    {"gareParis": "Paris Gare de Lyon", "gare": "Lyon Part-Dieu", "distanceKm": 429.3, "prix": {"actif": 425.0, "actifPlus": 679.0}, "trains": {"actif": {"aller": 18.0, "retour": 19.0}, "actifPlus": {"aller": 16.43, "retour": 17.43}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Montbard", "distanceKm": 215.3, "prix": {"actif": 399.0, "actifPlus": 626.0}, "trains": {"actif": {"aller": 4.0, "retour": 4.0}, "actifPlus": {"aller": 3.86, "retour": 3.71}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Belfort-Montbéliard TGV", "distanceKm": 449.0, "prix": {"actif": 465.0, "actifPlus": 736.0}, "trains": {"actif": {"aller": 8.0, "retour": 8.0}, "actifPlus": {"aller": 7.71, "retour": 7.71}}, "lyria": true, "noteDistance": "Distance SNCF (calcul sur les voies non fiable)"},
    {"gareParis": "Paris Gare de Lyon", "gare": "Avignon TGV", "distanceKm": 656.6, "prix": {"actif": 445.0, "actifPlus": 708.0}, "trains": {"actif": {"aller": 10.75, "retour": 11.0}, "actifPlus": {"aller": 10.29, "retour": 9.71}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Montpellier Saint-Roch", "distanceKm": 738.6, "prix": {"actif": 460.0, "actifPlus": 725.0}, "trains": {"actif": {"aller": 4.0, "retour": 5.0}, "actifPlus": {"aller": 4.0, "retour": 4.71}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Valence TGV", "distanceKm": 526.8, "prix": {"actif": 440.0, "actifPlus": 693.0}, "trains": {"actif": {"aller": 7.0, "retour": 8.0}, "actifPlus": {"aller": 7.0, "retour": 8.0}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Grenoble", "distanceKm": 555.6, "prix": {"actif": 440.0, "actifPlus": 697.0}, "trains": {"actif": {"aller": 7.0, "retour": 7.0}, "actifPlus": {"aller": 6.71, "retour": 6.57}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Nîmes Centre", "distanceKm": 688.9, "prix": {"actif": 455.0, "actifPlus": 746.0}, "trains": {"actif": {"aller": 4.0, "retour": 5.0}, "actifPlus": {"aller": 4.0, "retour": 4.71}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Besançon Franche-Comté TGV", "distanceKm": 363.2, "prix": {"actif": 420.0, "actifPlus": 661.0}, "trains": {"actif": {"aller": 6.0, "retour": 6.0}, "actifPlus": {"aller": 5.71, "retour": 5.71}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Dole Ville", "distanceKm": 332.8, "prix": {"actif": 420.0, "actifPlus": 646.0}, "trains": {"actif": {"aller": 5.0, "retour": 5.0}, "actifPlus": {"aller": 4.71, "retour": 4.43}}, "lyria": true},
    {"gareParis": "Paris Gare de Lyon", "gare": "Aix-en-Provence TGV", "distanceKm": 730.5, "prix": {"actif": 455.0, "actifPlus": 727.0}, "trains": {"actif": {"aller": 11.25, "retour": 10.0}, "actifPlus": {"aller": 10.57, "retour": 9.0}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Lyon Saint-Exupéry TGV", "distanceKm": 441.1, "prix": {"actif": 425.0, "actifPlus": 679.0}, "trains": {"actif": {"aller": 7.0, "retour": 7.0}, "actifPlus": {"aller": 6.71, "retour": 6.57}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Marseille Saint-Charles", "distanceKm": 749.9, "prix": {"actif": 455.0, "actifPlus": 727.0}, "trains": {"actif": {"aller": 12.5, "retour": 11.5}, "actifPlus": {"aller": 12.0, "retour": 10.43}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Nîmes Pont-du-Gard", "distanceKm": 679.3, "prix": {"actif": 455.0, "actifPlus": 746.0}, "trains": {"actif": {"aller": 3.0, "retour": 3.0}, "actifPlus": {"aller": 3.0, "retour": 3.29}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Toulon", "distanceKm": 816.7, "prix": {"actif": 460.0, "actifPlus": 735.0}, "trains": {"actif": {"aller": 4.75, "retour": 6.0}, "actifPlus": {"aller": 5.0, "retour": 6.0}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Lyon Perrache", "distanceKm": 434.3, "prix": {"actif": 425.0, "actifPlus": 679.0}, "trains": {"actif": {"aller": 15.0, "retour": 15.0}, "actifPlus": {"aller": 14.29, "retour": 14.14}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Le Creusot-Montceau TGV", "distanceKm": 308.8, "prix": {"actif": 415.0, "actifPlus": 657.0}, "trains": {"actif": {"aller": 7.0, "retour": 7.0}, "actifPlus": {"aller": 6.57, "retour": 6.71}}, "lyria": false},
    {"gareParis": "Paris Gare de Lyon", "gare": "Mâcon-Loché TGV", "distanceKm": 365.4, "prix": {"actif": 423.0, "actifPlus": 666.0}, "trains": {"actif": {"aller": 7.0, "retour": 6.0}, "actifPlus": {"aller": 7.0, "retour": 5.71}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Arras", "distanceKm": 179.4, "prix": {"actif": 376.0, "actifPlus": 598.0}, "trains": {"actif": {"aller": 10.0, "retour": 10.0}, "actifPlus": {"aller": 9.14, "retour": 9.14}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Béthune", "distanceKm": 217.2, "prix": {"actif": 407.0, "actifPlus": 648.0}, "trains": {"actif": {"aller": 3.0, "retour": 3.0}, "actifPlus": {"aller": 3.14, "retour": 3.14}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Valenciennes", "distanceKm": 239.8, "prix": {"actif": 434.0, "actifPlus": 690.0}, "trains": {"actif": {"aller": 4.0, "retour": 3.0}, "actifPlus": {"aller": 3.86, "retour": 3.0}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Lille Europe", "distanceKm": 235.7, "prix": {"actif": 435.0, "actifPlus": 692.0}, "trains": {"actif": {"aller": 6.0, "retour": 6.0}, "actifPlus": {"aller": 5.86, "retour": 6.0}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Calais-Fréthun", "distanceKm": 336.3, "prix": {"actif": 528.0, "actifPlus": 842.0}, "trains": {"actif": {"aller": 5.0, "retour": 5.0}, "actifPlus": {"aller": 4.29, "retour": 4.71}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Boulogne Ville", "distanceKm": 373.2, "prix": {"actif": 528.0, "actifPlus": 842.0}, "trains": {"actif": {"aller": 5.0, "retour": 5.0}, "actifPlus": {"aller": 4.29, "retour": 4.71}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Lille Flandres", "distanceKm": 225.2, "prix": {"actif": 435.0, "actifPlus": 692.0}, "trains": {"actif": {"aller": 14.75, "retour": 14.0}, "actifPlus": {"aller": 14.0, "retour": 13.14}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Douai", "distanceKm": 204.7, "prix": {"actif": 392.0, "actifPlus": 624.0}, "trains": {"actif": {"aller": 5.0, "retour": 6.0}, "actifPlus": {"aller": 4.57, "retour": 5.14}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Lens", "distanceKm": 198.5, "prix": {"actif": 389.0, "actifPlus": 619.0}, "trains": {"actif": {"aller": 4.0, "retour": 3.0}, "actifPlus": {"aller": 3.86, "retour": 3.14}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Hazebrouck", "distanceKm": 251.3, "prix": {"actif": 464.0, "actifPlus": 739.0}, "trains": {"actif": {"aller": 3.0, "retour": 3.0}, "actifPlus": {"aller": 3.14, "retour": 3.14}}, "lyria": false},
    {"gareParis": "Paris Nord", "gare": "Dunkerque", "distanceKm": 315.5, "prix": {"actif": 503.0, "actifPlus": 800.0}, "trains": {"actif": {"aller": 4.0, "retour": 5.0}, "actifPlus": {"aller": 4.14, "retour": 4.86}}, "lyria": false},
    {"gareParis": "Paris Est", "gare": "Champagne-Ardenne TGV", "distanceKm": 141.4, "prix": {"actif": 368.0, "actifPlus": 586.0}, "trains": {"actif": {"aller": 8.0, "retour": 5.0}, "actifPlus": {"aller": 6.43, "retour": 4.71}}, "lyria": false},
    {"gareParis": "Paris Est", "gare": "Strasbourg", "distanceKm": 438.5, "prix": {"actif": 469.0, "actifPlus": 747.0}, "trains": {"actif": {"aller": 10.0, "retour": 8.25}, "actifPlus": {"aller": 9.43, "retour": 7.86}}, "lyria": false},
    {"gareParis": "Paris Est", "gare": "Meuse TGV", "distanceKm": 235.7, "prix": {"actif": 420.0, "actifPlus": 668.0}, "trains": {"actif": {"aller": 4.0, "retour": 4.0}, "actifPlus": {"aller": 4.0, "retour": 3.57}}, "lyria": false},
    {"gareParis": "Paris Est", "gare": "Metz Ville", "distanceKm": 313.3, "prix": {"actif": 449.0, "actifPlus": 715.0}, "trains": {"actif": {"aller": 7.0, "retour": 9.0}, "actifPlus": {"aller": 7.0, "retour": 8.14}}, "lyria": false},
    {"gareParis": "Paris Est", "gare": "Reims", "distanceKm": 145.9, "prix": {"actif": 368.0, "actifPlus": 586.0}, "trains": {"actif": {"aller": 7.0, "retour": 7.0}, "actifPlus": {"aller": 6.57, "retour": 6.43}}, "lyria": false},
    {"gareParis": "Paris Est", "gare": "Nancy", "distanceKm": 327.7, "prix": {"actif": 449.0, "actifPlus": 715.0}, "trains": {"actif": {"aller": 7.0, "retour": 8.0}, "actifPlus": {"aller": 6.86, "retour": 7.29}}, "lyria": false},
    {"gareParis": "Paris Est", "gare": "Châlons-en-Champagne", "distanceKm": 196.0, "prix": {"actif": 372.0, "actifPlus": 591.0}, "trains": {"actif": {"aller": 1.0, "retour": 1.0}, "actifPlus": {"aller": 0.71, "retour": 0.86}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Tours", "distanceKm": 223.2, "prix": {"actif": 409.0, "actifPlus": 633.0}, "trains": {"actif": {"aller": 7.0, "retour": 6.0}, "actifPlus": {"aller": 6.0, "retour": 5.43}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Le Mans", "distanceKm": 201.1, "prix": {"actif": 404.0, "actifPlus": 625.0}, "trains": {"actif": {"aller": 11.5, "retour": 12.0}, "actifPlus": {"aller": 10.71, "retour": 10.71}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Saint-Pierre-des-Corps", "distanceKm": 220.4, "prix": {"actif": 409.0, "actifPlus": 633.0}, "trains": {"actif": {"aller": 13.0, "retour": 12.25}, "actifPlus": {"aller": 12.29, "retour": 12.0}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Poitiers", "distanceKm": 317.7, "prix": {"actif": 429.0, "actifPlus": 665.0}, "trains": {"actif": {"aller": 14.75, "retour": 10.75}, "actifPlus": {"aller": 13.86, "retour": 10.57}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Châtellerault", "distanceKm": 290.4, "prix": {"actif": 419.0, "actifPlus": 651.0}, "trains": {"actif": {"aller": 5.0, "retour": 5.0}, "actifPlus": {"aller": 4.57, "retour": 5.0}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Vendôme-Villiers-sur-Loir", "distanceKm": 161.4, "prix": {"actif": 396.0, "actifPlus": 616.0}, "trains": {"actif": {"aller": 8.0, "retour": 7.0}, "actifPlus": {"aller": 7.29, "retour": 6.57}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Sablé-sur-Sarthe", "distanceKm": 254.0, "prix": {"actif": 415.0, "actifPlus": 641.0}, "trains": {"actif": {"aller": 3.0, "retour": 2.0}, "actifPlus": {"aller": 2.86, "retour": 1.71}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Laval", "distanceKm": 289.0, "prix": {"actif": 419.0, "actifPlus": 651.0}, "trains": {"actif": {"aller": 6.0, "retour": 6.0}, "actifPlus": {"aller": 6.0, "retour": 5.29}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Angers Saint-Laud", "distanceKm": 302.7, "prix": {"actif": null, "actifPlus": 660.0}, "trains": {"actif": {"aller": 13.0, "retour": 14.0}, "actifPlus": {"aller": 12.43, "retour": 13.29}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "La Rochelle Ville", "distanceKm": 459.3, "prix": {"actif": null, "actifPlus": 689.0}, "trains": {"actif": {"aller": 6.75, "retour": 6.75}, "actifPlus": {"aller": 6.71, "retour": 6.57}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Angoulême", "distanceKm": 428.0, "prix": {"actif": null, "actifPlus": 678.0}, "trains": {"actif": {"aller": 6.0, "retour": 6.0}, "actifPlus": {"aller": 6.43, "retour": 6.43}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Bordeaux Saint-Jean", "distanceKm": 537.0, "prix": {"actif": null, "actifPlus": 711.0}, "trains": {"actif": {"aller": 19.25, "retour": 21.0}, "actifPlus": {"aller": 19.0, "retour": 20.43}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Ruffec", "distanceKm": 383.4, "prix": {"actif": null, "actifPlus": 672.0}, "trains": {"actif": {"aller": 0.0, "retour": 0.0}, "actifPlus": {"aller": 0.0, "retour": 0.0}}, "lyria": false, "note": "Ruffec : l'abonnement MAX ACTIF+ y est vendu, mais aucun TGV INOUI ni Lyria ne s'y arrête dans les horaires SNCF (décembre 2026 à mai 2027), seuls des TER desservent la gare. Prix par train non calculable."},
    {"gareParis": "Paris Montparnasse", "gare": "Lorient", "distanceKm": 542.2, "prix": {"actif": null, "actifPlus": 701.0}, "trains": {"actif": {"aller": 9.0, "retour": 9.0}, "actifPlus": {"aller": 8.43, "retour": 8.71}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Niort", "distanceKm": 392.0, "prix": {"actif": null, "actifPlus": 672.0}, "trains": {"actif": {"aller": 6.75, "retour": 6.75}, "actifPlus": {"aller": 6.71, "retour": 6.57}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Nantes", "distanceKm": 390.0, "prix": {"actif": null, "actifPlus": 685.0}, "trains": {"actif": {"aller": 15.25, "retour": 16.25}, "actifPlus": {"aller": 14.29, "retour": 15.0}}, "lyria": false},
    {"gareParis": "Paris Montparnasse", "gare": "Rennes", "distanceKm": 363.1, "prix": {"actif": null, "actifPlus": 681.0}, "trains": {"actif": {"aller": 17.0, "retour": 16.0}, "actifPlus": {"aller": 16.71, "retour": 15.29}}, "lyria": false}
  ]
};
