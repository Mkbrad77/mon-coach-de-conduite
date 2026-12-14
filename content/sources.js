// Références officielles. `checked` = date à laquelle la référence a été consultée/recoupée en ligne
// pendant la conception (null = référence connue mais non revérifiée en ligne : à contrôler).
export const CONTENT_UPDATED = '2026-12-14';

export const SOURCES = {
  'code-route': { org: 'Légifrance', title: 'Code de la route (partie réglementaire)', url: 'https://www.legifrance.gouv.fr/codes/texte_lc/LEGITEXT000006074228', checked: null },
  'signalisation': { org: 'Légifrance', title: 'Arrêté du 24 novembre 1967 relatif à la signalisation des routes et des autoroutes (renvoie à l’instruction interministérielle)', url: 'https://www.legifrance.gouv.fr/loda/id/LEGITEXT000006075080', checked: '2026-12-14' },
  'R412-chap': { org: 'Légifrance', title: 'Code de la route, chapitre II : conduite des véhicules (art. R412-1 à R412-52)', url: 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000006159599', checked: '2026-12-14' },
  'R412-9': { org: 'Légifrance', title: 'Art. R412-9 : circulation près du bord droit ; dérogation dans les giratoires à plusieurs voies', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000050965688', checked: '2026-12-14' },
  'R412-11-1': { org: 'Légifrance', title: 'Art. R412-11-1 : « corridor de sécurité » (véhicule d’intervention ou en détresse arrêté)', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000037408335', checked: '2026-12-14' },
  'R412-12': { org: 'Légifrance', title: 'Art. R412-12 : distance de sécurité', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000051682619', checked: null },
  'R414-4': { org: 'Légifrance', title: 'Art. R414-4 : conditions du dépassement (1 m / 1,50 m)', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006842216', checked: '2026-12-14' },
  'R414-sect': { org: 'Légifrance', title: 'Code de la route, section « Dépassement » (art. R414-4 à R414-17)', url: 'https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006074228/LEGISCTA000006177131/', checked: '2026-12-14' },
  'R415-chap': { org: 'Légifrance', title: 'Code de la route, chapitre V : intersections et priorité de passage (art. R415-1 à R415-15)', url: 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000006159602/', checked: '2026-12-14' },
  'R415-10': { org: 'Légifrance', title: 'Art. R415-10 : priorité dans les carrefours à sens giratoire', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006842250', checked: '2026-12-14' },
  'sr-croisement': { org: 'Sécurité routière', title: 'Croisement et dépassement', url: 'https://www.securite-routiere.gouv.fr/reglementation-liee-la-route/croisement-et-depassement', checked: '2026-12-14' },
  'sr-vitesse': { org: 'Sécurité routière', title: 'Dépliant « La vitesse : connaissez-vous ses effets et ses risques ? » (2023)', url: 'https://www.securite-routiere.gouv.fr/sites/default/files/2024-01/sr_vitesse_depliant_2023_bd.pdf', checked: '2026-12-14' },
  'sr-jeunes': { org: 'Sécurité routière', title: 'Dépliant « Jeunes conducteurs » (2026)', url: 'https://www.securite-routiere.gouv.fr/sites/default/files/2026-03/nv_depliant_jeune_conducteur-exe_hd.pdf', checked: '2026-12-14' },
  'sr-guide': { org: 'Sécurité routière', title: 'Le guide du bon conducteur en voiture (2026)', url: 'https://www.securite-routiere.gouv.fr/sites/default/files/2026-07/nv_guide_bon_conducteur-exe_bd.pdf', checked: '2026-12-14' },
  'sr-velo': { org: 'Sécurité routière', title: 'Circuler à vélo en toute sécurité (2022)', url: 'https://www.securite-routiere.gouv.fr/sites/default/files/2023-10/sr_velo_depliant_bd_2022.pdf', checked: '2026-12-14' },
  'sr-alcool': { org: 'Sécurité routière', title: 'Réglementation de l’alcool au volant', url: 'https://www.securite-routiere.gouv.fr/reglementation-liee-aux-risques/reglementation-de-lalcool-au-volant', checked: '2026-12-14' },
  'sr-telephone': { org: 'Sécurité routière', title: 'Réglementation du téléphone au volant', url: 'https://www.securite-routiere.gouv.fr/reglementation-liee-aux-risques/reglementation-du-telephone-au-volant', checked: '2026-12-14' },
  'sr-permis-b': { org: 'Sécurité routière', title: 'Passer son permis B', url: 'https://www.securite-routiere.gouv.fr/les-differents-permis-de-conduire/permis-auto-categorie-b/passer-son-permis-b', checked: '2026-12-14' },
  'arrete-2010': { org: 'Légifrance', title: 'Arrêté du 19 février 2010 relatif aux modalités de l’épreuve pratique du permis B', url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000021897924', checked: '2026-12-14' },
  'sp-permis-b': { org: 'Service-Public', title: 'Permis de conduire de catégorie B (épreuve pratique : 32 min, 20 points)', url: 'https://www.service-public.fr/particuliers/vosdroits/F2825', checked: '2026-12-14' },
  'gqs': { org: 'Ministère de l’Intérieur', title: 'Les gestes qui sauvent', url: 'https://www.interieur.gouv.fr/actualites/actualites-du-ministere/gestes-qui-sauvent', checked: '2026-12-14' },
  'psc-2026': { org: 'Sécurité civile', title: 'Références techniques nationales PSC (juillet 2026)', url: 'https://www.securite-civile.interieur.gouv.fr/sites/securitecivile/files/medias/documents/2026-07/References-techniques-nationales-PSC_juillet-2026.pdf', checked: '2026-12-14' },
  'lom-pietons': { org: 'Banque des Territoires', title: 'Neutralisation du stationnement 5 m en amont des passages piétons (loi LOM, échéance 31/12/2026)', url: 'https://www.banquedesterritoires.fr/suppression-des-places-de-stationnement-aux-abords-des-passages-pour-pietions-quelle-reglementation', checked: '2026-12-14' },
};

// Nature d'une règle : distinction exigée entre obligation, recommandation, pratique et exception.
export const NATURE = {
  O: { label: 'Obligation', cls: 'n-o', help: 'Règle du Code de la route : la non-respecter est une infraction.' },
  R: { label: 'Recommandation', cls: 'n-r', help: 'Conseil de sécurité officiel, pas une obligation légale.' },
  P: { label: 'Pratique', cls: 'n-p', help: 'Bonne pratique de conduite enseignée en auto-école.' },
  E: { label: 'Exception', cls: 'n-e', help: 'Cas particulier qui modifie la règle générale.' },
};
