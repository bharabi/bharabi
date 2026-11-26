# 🦜 Parlo

Application web d'apprentissage des langues, ludique et sans installation, pour les francophones.
Elle propose des leçons courtes, un parcours progressif, de l'XP, une série de jours et des cœurs.

## Lancer l'application

Aucune dépendance. Ouvre `index.html` dans un navigateur, ou sers le dossier :

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

## Fonctionnalités

- **2 cours** : anglais 🇬🇧 et espagnol 🇪🇸 (4 unités, 9 leçons + 4 révisions chacun)
- **Parcours** en zigzag : les leçons se débloquent dans l'ordre, chaque unité se termine par une révision 🏆
- **6 types d'exercices** :
  - QCM « Comment dit-on… ? » et « Que signifie… ? »
  - écoute (synthèse vocale du navigateur, avec un mode lent 🐢)
  - construction de phrase avec une banque de mots (dans les deux sens)
  - dictée (écrire la phrase entendue)
  - association de paires
  - saisie libre, tolérante sur la casse, la ponctuation, les articles et les accents
- **Gamification** : XP, objectif quotidien, série de jours 🔥, cœurs ❤️ (un par erreur, un récupéré toutes les 20 min), combos, confettis
- **Entraînement** : révise les leçons terminées sans perdre de cœurs et regagne un cœur
- **Profil** : statistiques, graphique des 7 derniers jours, réglages (objectif, sons)
- Raccourcis clavier : `1`–`9` pour choisir, `Entrée` pour vérifier, `Retour arrière` pour retirer un mot
- Mode sombre automatique, responsive (mobile et ordinateur)
- La progression est sauvegardée en local (`localStorage`)

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Point d'entrée |
| `styles.css` | Styles (thème clair et sombre) |
| `data.js` | Contenu des cours (mots et phrases) |
| `app.js` | Logique : écrans, génération des exercices, progression |

## Ajouter du contenu

Dans `data.js`, chaque leçon contient :

```js
{
  title: 'Nourriture', icon: '🍎',
  words: [['apple', 'pomme'], ['the bill', "l'addition", ['bill', 'check']]], // [cible, français, alternatives]
  sentences: [['I eat an apple.', 'Je mange une pomme.']]                     // [cible, français]
}
```

Pour ajouter une langue, ajoute une entrée dans `COURSES` avec son code de voix (`lang: 'it-IT'`, par exemple).
Les exercices sont générés automatiquement à partir des mots et des phrases.
