# Pixxle Sense 1.0.0-beta.1 — distribution communautaire

[English documentation](docs/en/CHANGELOG.md) · **Français**

Première bêta destinée à la distribution, issue de la bêta de développement 15. La numérotation publique repart à 1 ; les archives de développement 2 à 15 sont conservées séparément. Contrôles avant distribution :

- Découverte des traductions via les liens `hreflang` de l’en-tête ; normalisation des langues régionales et repli sur un `hreflang` autoréférent si `html lang` manque.
- Cache d’indexation invalidé pour appliquer cette découverte aux nouvelles captures.
- Vocabulaire procédural espagnol enrichi avec des formes impératives générales.
- Interface et commandes de médias en espagnol ; commandes de médias également localisées en anglais.
- Tests du CLI, du cœur et des Workers distribués en FR/EN/ES, avec preuves bornées au corpus choisi.

## Historique de développement

# 1.0.0-beta.15

- Nouveau nom public : Pixxle Sense dans le widget, WordPress, l’aperçu et la documentation.
- Balise `sense-assistant`, shortcode `sense_assistant`, fichiers et API conservés pour compatibilité.

# 1.0.0-beta.14

- Signature « SENSE IA by », lien Pixxle uniquement sur le logo, copyright en gras avec année courante calculée localement.

# SENSE 1.0.0-beta.13

- Signature de l’éditeur dans le chat : logo Pixxle fourni, lien vers https://www.pixxle.io/ et copyright 2026.
- Logo vectoriel embarqué et adapté à la couleur du thème, distinct du logo du site ; aucun chargement distant de la signature.
- Personnalisation et masquage existants conservés ; signature maintenue lors du changement de langue.

# SENSE 1.0.0-beta.12

- Plusieurs URL de départ avec `--url` répétable ou URL positionnelles ; option explicite `--multilingual` facultative.
- Parcours commun avec déduplication, limites globales, filtres et respect de robots.txt/noindex. Les entrées doivent partager la même origine.
- `capture.json` conserve toutes les langues sources pour les reconstructions hors réseau et l’import de traductions ; l’index par défaut reste compatible.

# SENSE 1.0.0-beta.11

- Index séparés par langue et manifeste `languages.json`, avec compatibilité de l’index par défaut.
- Import de contenus et de traductions fournis par l’éditeur ; modèle à traduire, empreinte du texte source et refus des traductions périmées.
- Sélecteur de langue dans le widget, interface FR/EN et attribut HTML/WordPress `lang`. Chargement du seul corpus choisi et remise à zéro de la conversation au changement de langue.
- Session anglaise sans application des normalisations relationnelles propres au français. Aucun LLM ni traduction automatique.

# SENSE 1.0.0-beta.10

- Liquid glass : zone de saisie flottante centrée (900 px maximum), bouton circulaire intégré et flèche vectorielle.
- Suppression du double contour du champ et de la bande pleine largeur ; focus discret sur le bloc complet, adaptation mobile et libellés accessibles conservés.

# SENSE 1.0.0-beta.9

- Liquid glass : boutons avec texte en pilule, fermeture et envoi circulaires de 44 px avec libellés accessibles ; champs et sélecteurs arrondis.
- Flou, transparence et style moderne conservés. Inspiration : https://developer.apple.com/fr/documentation/technologyoverviews/liquid-glass

# SENSE 1.0.0-beta.8

- Liquid glass plus transparent : teinte principale à 52 % en clair et 60 % en sombre, flou de 48 px et saturation de 180 %.
- Reflets discrets, bordures lumineuses et surfaces de contrôle translucides ; style moderne inchangé.
- Préférences de réduction de transparence et repli opaque conservés.

# SENSE 1.0.0-beta.7

- Styles prédéfinis moderne et liquid glass, combinables aux palettes claire et sombre.
- Attributs HTML/PHP et WordPress `design`, `background` et `color`, avec validation des couleurs et repli opaque sans flou.
- API JavaScript `design`, `backgroundColor`, `textColor` ; paramètres existants conservés.
- Aperçu local avec sélecteurs de style, thème et couleurs, et balise à copier.
- Moteur documentaire et données figées inchangés.

# SENSE 1.0.0-beta.6

- Balise `<sense-assistant>` utilisable en HTML et PHP, avec `appearance="search"` ou `appearance="button"`.
- Modal commun à 20 px des bords, arrondi de 20 px, fermeture et reprise de conversation.
- Affichage mot à mot ou immédiat, sélection dans le chat et bouton « Afficher tout » ; réduction des animations respectée.
- Options WordPress `appearance`, `button_label` et `response_mode` ; API JavaScript existante conservée.
- Démonstration autonome avec deux balises ; moteur documentaire inchangé.

# SENSE 1.0.0-beta.5

- Barre de recherche « Demander à SENSE », puis conversation dans la page ou dans un grand panneau modal.
- Panneau plein écran sur mobile, fermeture par Échap, focus restauré et conversation conservée.
- API de présentation `open`, `close`, `submit` pour les formulaires existants.
- Options WordPress `presentation="search"` et `display="dialog"`.
- Compatibilité avec le chat intégré et les options de personnalisation existantes ; moteur documentaire inchangé.

# SENSE 1.0.0-beta.4

- Personnalisation du widget web et WordPress : logo, identité, message d’accueil, saisie, couleur d’accent, thème clair/sombre et mention configurable ou masquable.
- Paramètres de présentation validés sans HTML ni CSS arbitraire ; contraste du texte des boutons adapté à la couleur.

- Clarifications dans le chat et le widget web : choix radio courts, puis affichage du seul tutoriel sélectionné. Les choix proviennent des passages récupérés.
- Distribution classée et version précédente conservée dans `/repo/versions`.

Cette livraison remplace les premiers bundles bêta. Le widget web, WordPress,
Capacitor et les ressources Swift/Kotlin utilisent désormais le même moteur
relationnel que le chat du laboratoire, avec le corpus structuré de l’indexeur.

- Analyse relationnelle française bornée et conservation du contexte de dialogue.
- Recherche de prérequis de validation avec citation, sans inventer de délai.
- Extraction de passages, procédures, durées, liens et médias avec preuve exacte.
- Vidéo de procédure provenant du même article, liens et lecteurs intégrés.
- Indexeur Node autonome et distributions sans CDN ni API de réponse.
- Sources et modèle issus de données synthétiques inclus ; données réservées et
  contenus réels Pixxle exclus de l’archive communautaire.

Il s’agit d’une bêta de technologie documentaire, avec un domaine linguistique
limité. Les tests techniques ne démontrent pas une compréhension générale ni
une validation humaine indépendante.
