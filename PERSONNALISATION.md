# Pixxle Sense — Personnalisation

La documentation est regroupée par langue :

- [Français : Personnalisation](docs/fr/CUSTOMIZATION.md)
- [English](docs/en/CUSTOMIZATION.md)

[Documentation française](docs/fr/README.md) · [English documentation](docs/en/README.md)

## Bulles et présentation du chat (bêta 5)

Les options suivantes s’ajoutent aux thèmes clair/sombre et aux designs `modern`/`glass`. Sans `chat-style`, l’apparence précédente est conservée.

```html
<sense-assistant
  index="/sense-index/languages.json"
  appearance="search" theme="light" design="modern"
  font-family="Nunito, sans-serif"
  chat-style="bubbles" bubble-radius="22" message-gap="16"
  conversation-width="800"
  user-bubble-color="#ede9fe" user-text-color="#452475"
  answer-bubble-color="#ffffff" answer-text-color="#172131"
  response-mode="word">
</sense-assistant>
```

- `chat-style` : `auto` (compatibilité), `bubbles` ou `plain` (texte sans fond).
- `bubble-radius` : arrondi des bulles, de 0 à 40 pixels.
- `message-gap` : marge verticale des messages, de 8 à 40 pixels.
- `conversation-width` : largeur maximale, de 480 à 1200 pixels ; les petits écrans restent fluides.
- Les quatre couleurs acceptent un code hexadécimal `#RGB` ou `#RRGGBB`. Choisissez des couples texte/fond suffisamment contrastés. Une couleur explicite est opaque, y compris avec le design verre ; omettez-la pour garder la palette du thème.

WordPress :

```text
[sense_assistant index="/sense-index/languages.json" appearance="search" theme="light" chat_style="bubbles" bubble_radius="22" message_gap="16" conversation_width="800" user_bubble_color="#ede9fe" user_text_color="#452475" answer_bubble_color="#ffffff" answer_text_color="#172131"]
```

API JavaScript : mêmes options en camelCase (`chatStyle`, `bubbleRadius`, `messageGap`, `conversationWidth`, `userBubbleColor`, `userTextColor`, `answerBubbleColor`, `answerTextColor`) dans `mountSiteAssistant`. La police doit déjà être chargée par le site. Les styles restent isolés dans le Shadow DOM. L’indexation et les réponses sont indépendantes de la présentation.
