# Pixxle Sense 1.0.0-beta.4

## 1.0.0-beta.5 — 10 décembre 2026

- Amélioration du classement action/objet et des relances de téléchargement.
- Bulles, couleurs, arrondi, espacement et largeur configurables en HTML, JavaScript et WordPress.
- Compatibilité des index, thèmes, réponses riches et accès inter-rubriques conservée.

- Index général multilingue conservant les branches d’URL et les relations entre liens de contenu.
- Préférence automatique pour la page courante entre réponses aussi pertinentes ; les sources transversales restent accessibles.
- Compatibilité des anciens index, scopes explicites, médias, liens, choix de clarification et adaptateurs conservés.
- [Installation et migration bêta 4](BETA4.md).

# Pixxle Sense 1.0.0-beta.3

- Sélection des procédures à partir de l’action du titre principal et du contexte du document.
- Index de rubrique explicites avec `--scope`, rapport d’erreurs du crawl et diagnostic des index absents.
- [Installation et migration bêta 3](BETA3.md).

# Pixxle Sense 1.0.0-beta.2

- Clarification de validation avec trois choix radio et filtrage des résumés d’articles associés pour éviter les faux conflits de règles.
- Extraction structurée partagée entre navigateur et indexeur : CMS, FAQ, listes, tableaux et hiérarchie des titres.
- Procédures réunissant leurs paragraphes, ressources liées à leurs passages et vidéos triées par langue déclarée.
- Relances contextuelles FR/EN/ES et contrôles de distribution reproductibles.
- Une nouvelle indexation est nécessaire. [Migration et limites](BETA2.md).

# Pixxle Sense 1.0.0-beta.1

[Documentation](README.md) · [English](../en/CHANGELOG.md)

Première bêta publique de Pixxle Sense, proposée par l’équipe Pixxle Developer sous licence Apache 2.0.

## Fonctionnalités

- Réponses documentaires avec sources, calculées localement sur le CPU de l’utilisateur, sans LLM ni API de réponse externe.
- Indexeur de sites avec plusieurs URL de départ, découverte des liens `hreflang` et index séparés par langue.
- Interface et recherche documentaire en français, anglais et espagnol, à partir des contenus disponibles dans chaque langue.
- Chat intégrable en HTML/PHP, barre de recherche ou bouton ouvrant une conversation en modal.
- Thèmes, couleurs et identité personnalisables ; affichage immédiat ou mot à mot.
- Réponses structurées avec liens, images, vidéos et choix de clarification selon les sources disponibles.
- Plugin WordPress et adaptateurs Swift, Kotlin et Capacitor.

## Limites de la bêta

La couverture linguistique reste limitée ; l’analyse relationnelle enrichie concerne actuellement le français. Certaines relances conversationnelles restent non prises en charge. Le moteur ne traduit pas automatiquement les contenus et n’effectue pas d’opérations sur les comptes utilisateurs.

Les contrôles techniques ne constituent pas une validation humaine indépendante. Consultez le rapport de vérification pour le détail des tests et les limites connues.
