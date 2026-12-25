# Sweet Valley — sources

Le jeu en ligne publié (`docs/index.html`, https://renopse.github.io/ProjetPLMRenaud/) est assemblé à partir de `src/` :

- `src/template.html` : page, styles, règle ; les scripts y sont insérés à la place des marqueurs `/*@@fichier@@*/`
- `src/data.js` : les 125 tuiles dessinées (terrain `t`, rivières `r`, chemins `p`, items `i`, pont `b`, dessin `s`)
- `src/engine.js` : règles, objectifs (`OBJROWS`, nombres par défaut = colonne D de l'onglet « Objectifs » du gsheet « Liste des objectifs »), paquet, scores, bots
- `src/ui.js` : interface, dessin des tuiles et des icônes d'objectifs, réseau (PeerJS + relais MQTT)
- `src/changelog.js` : nouveautés ; la première entrée donne le numéro de version
- `src/peerjs.js` : bibliothèque PeerJS 1.5.4

Construire le jeu : `python3 sweet-valley/build.py` (écrit `docs/index.html`).

Planche à imprimer (PNP) : `node sweet-valley/pnp/print.js <dossier>` après la construction ; produit `decoupe.pdf` (feuilles recto-verso, tuiles tour et bonus, feuille de score) et `deck.json`. Nécessite Playwright + Chromium.
