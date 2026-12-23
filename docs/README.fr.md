# right-model

**Le bon modèle Claude et le bon effort pour chaque demande, choisis pour toi.** Un mod pour Claude Code : Haiku pour une petite question, Opus pour le vrai travail, et tu vois toujours ce qui a été choisi.

![Le bandeau au-dessus de la saisie après trois demandes](../assets/bar.png)

## Installer

Dans une session Claude Code, au terminal :

```
/plugin install right-model --marketplace Smery55/right-model
```

Dans l’application de bureau : **+** à côté de la zone de saisie, puis **Plugins**, **Add marketplace** avec `Smery55/right-model`, puis **Add plugin**. Commence ensuite une nouvelle conversation.

## Ce qu’il fait

- **Modèle** : choisi à la première demande d’une conversation. Ensuite il peut monter, jamais descendre, car changer de modèle fait relire toute la conversation. Le modèle du sélecteur reste le plafond.
- **Effort** : ajusté à chaque demande.
- **Sous-agents** : chacun reçoit son propre modèle et son propre effort.
- **Plus léger / Plus fort** : corrige le choix. Le mod apprend de tes 12 dernières corrections.
- **✦ Améliorer** : transforme ton brouillon en demande claire et complète. Rien n’est jamais envoyé à ta place, et **Annuler** rend ton texte.
- **`/right-model improve`** suivi de ton brouillon : la même réécriture, dès le premier message, quand les boutons du bandeau sont encore inactifs dans l’app.
- **`/right-model stats`** : ce que le mod a changé en 30 jours.
- **Langue** : celle de ton ordinateur. 36 langues incluses, les autres sont traduites une fois par Claude.

## Réglages

Dans `/config`, au terminal : `profile` (`balanced`, `savings` pour des modèles plus légers, `quality` pour plus de réflexion) et `language` (`auto`, ou un code comme `fr`).

## Coût et données

Chaque demande passe d’abord par un court appel à Haiku, et **Améliorer** appelle Opus : ces appels comptent dans ton usage. Tout passe par ta propre session Claude Code, sans autre serveur. Un journal reste sur ton ordinateur, sans le texte de tes demandes.

## Couper ou retirer

`/right-model` ou un clic sur la pastille pour la conversation en cours ; `claude plugin uninstall right-model` pour de bon.

La [page en anglais](../README.md) est la référence complète.
