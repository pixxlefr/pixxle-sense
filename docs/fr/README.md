# Documentation Pixxle Sense

> Candidate bêta 2 : utilisez l’archive locale préparée ou compilez les sources. Elle n’est pas encore publiée sur GitHub. Voir [la migration bêta 2](BETA2.md).


**Français** · [English](../en/README.md) · [Présentation du projet](../../README.md)

Pixxle présente **SENSE**, un projet de l’équipe **Pixxle Developer** destiné aux développeurs qui souhaitent intégrer une assistance conversationnelle locale dans leurs sites et applications, à partir de leurs propres contenus, sans LLM ni API de réponse externe.

Ces guides concernent **1.0.0-beta.2** :

- [Installation et démarrage pas à pas](INSTALLATION.md) : essayer la démonstration, créer un index, installer le chat et vérifier le résultat.
- [Personnalisation](CUSTOMIZATION.md) : barre de recherche, bouton, modal, mot à mot, thèmes, couleurs et identité.
- [Indexation multilingue](MULTILINGUAL.md) : plusieurs URL, `hreflang`, langues et traductions fournies par l’éditeur.
- [WordPress et Elementor](WORDPRESS.md) : extension, index et shortcode.
- [Swift : iOS et macOS](SWIFT.md).
- [Kotlin : Android](KOTLIN.md).
- [Capacitor](CAPACITOR.md).
- [Vérifications et limites connues](VERIFICATION.md).
- [Changelog](CHANGELOG.md).

Télécharger la distribution complète ou l’extension WordPress depuis [GitHub Releases](https://github.com/pixxlefr/pixxle-sense/releases). Les dossiers `web/`, `indexer/`, `swift/`, `kotlin/` et `capacitor/` mentionnés dans les instructions sont ceux de **l’archive de distribution décompressée**, pas ceux de la racine du dépôt source.

L’indexation se fait avec Node.js 22 ou supérieur, sur un poste de travail ou un serveur. L’hébergement sert ensuite des fichiers statiques. Les réponses sont calculées sur le CPU du visiteur, dans un Worker pour le widget web ; cette bêta n’utilise pas le GPU. Les médias distants peuvent contacter leur fournisseur à l’affichage.

Code et documentation technique : [Apache 2.0](../../LICENSE). Les contenus indexés, médias et marques conservent leurs droits respectifs ; voir [NOTICE](../../NOTICE).

## Soutenir le projet

Nous vous conseillons de conserver la signature **Pixxle Sense [logo Pixxle] — © année en cours - Pixxle** visible dans votre intégration, avec le lien du logo vers [Pixxle](https://www.pixxle.io/). C’est une façon de remercier l’équipe Pixxle Developer et de faire découvrir le projet à d’autres développeurs.

Il s’agit d’une recommandation, pas d’une condition supplémentaire à Apache 2.0. Le masquage du pied de page reste possible ; les obligations de conservation des mentions légales prévues par la licence restent applicables.

[Bêta 2 : améliorations et mise à jour](BETA2.md)
