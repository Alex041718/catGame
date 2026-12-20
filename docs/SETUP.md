# Installation et environnement

## Prérequis

| Outil | Version | Pour quoi |
|---|---|---|
| Node.js | ≥ 22 | serveur de dev, `npm run check`, `npm run smoke` (WebSocket intégré) |
| Google Chrome / Chromium / Brave | récent | `npm run smoke` (mode headless) |
| Connexion internet | — | three.js est chargé depuis unpkg.com |
| Python 3 + Pillow + numpy | optionnel | seulement pour régénérer les textures |

Aucune dépendance npm : pas de `npm install`, pas de build.

## Lancer

```bash
npm start                    # http://localhost:8000
PORT=9000 npm start          # autre port
```

## Vérifier

```bash
npm run check                # statique, 1 s
npm run smoke                # jeu réel dans Chrome headless + autotest
CHROME_PATH="/chemin/vers/chrome" npm run smoke   # si Chrome n'est pas trouvé
```

## Textures

Les PNG de `textures/` sont versionnés. Pour les régénérer :

```bash
pip install pillow numpy
python3 generate_textures.py
```

Le sol utilise une texture de bruit générée en JS (`getNoiseTexture` dans `src/engine/Assets.js`) :
aucun fichier nécessaire.

## Travailler avec un LLM local

Le projet est organisé pour qu'un petit modèle (7–14B) s'en sorte :

1. **Donnez-lui `AGENTS.md` en contexte système** (Aider : `--read AGENTS.md` ;
   Continue / Cline / OpenCode / Codex lisent `AGENTS.md` automatiquement ou via une règle).
2. **Ajoutez seulement les fichiers concernés** par la tâche (voir `docs/CODE_MAP.md`),
   pas tout le dépôt : tous les fichiers font moins de 400 lignes.
3. **Laissez-le exécuter les commandes** `npm run check` et `npm run smoke` : leur sortie
   indique le fichier et la ligne en cause. C'est ce qui manquait à la première version.
4. **Une tâche à la fois**, prise dans `roadmap.md`, avec la recette correspondante de `docs/RECIPES.md`.
5. Contexte conseillé : ≥ 16k tokens (AGENTS.md ≈ 2k, un fichier source ≈ 1–4k).

Exemple de prompt efficace :

> Lis AGENTS.md et docs/RECIPES.md section 2. Ajoute un objet "steak" qui soigne 15 PV.
> Fichiers : src/entities/Item.js, src/entities/Player.js, src/config.js, src/debug/autotest.js.
> Lance npm run check puis npm run smoke et corrige jusqu'à ce que les deux passent.
