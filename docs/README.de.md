# right-model

**Das passende Claude-Modell und der passende Aufwand für jede Anfrage, automatisch gewählt.** Ein Mod für Claude Code: Haiku für eine kurze Frage, Opus für echte Arbeit, und du siehst immer, was gewählt wurde.

![Die Leiste über dem Eingabefeld nach drei Anfragen](../assets/bar.png)

## Installieren

In einer Claude-Code-Sitzung im Terminal:

```
/plugin install right-model --marketplace Smery55/right-model
```

In der Desktop-App: **+** neben dem Eingabefeld, dann **Plugins**, **Add marketplace** mit `Smery55/right-model`, dann **Add plugin**. Beginne danach eine neue Unterhaltung.

## Was er macht

- **Modell**: wird bei der ersten Anfrage einer Unterhaltung gewählt. Danach kann es nur steigen, nie sinken, weil ein Modellwechsel die ganze Unterhaltung neu einlesen lässt. Das Modell aus der Auswahl bleibt die Obergrenze.
- **Aufwand**: wird bei jeder Anfrage angepasst.
- **Subagenten**: Jeder bekommt sein eigenes Modell und seinen eigenen Aufwand.
- **Leichter / Stärker**: korrigiert die Wahl. Der Mod lernt aus deinen letzten 12 Korrekturen.
- **✦ Verbessern**: macht aus deinem Entwurf eine klare, vollständige Anfrage. Nichts wird für dich abgeschickt, und **Rückgängig** bringt deinen Text zurück.
- **`/right-model improve`** gefolgt von deinem Entwurf: dieselbe Überarbeitung schon vor der ersten Nachricht, solange die Schaltflächen der Leiste in der App noch inaktiv sind.
- **`/right-model stats`**: was der Mod in 30 Tagen geändert hat.
- **Sprache**: die deines Computers. 36 Sprachen sind enthalten, alle anderen übersetzt Claude einmalig.

## Einstellungen

In `/config` im Terminal: `profile` (`balanced`, `savings` für leichtere Modelle, `quality` für mehr Nachdenken) und `language` (`auto` oder ein Code wie `de`).

## Kosten und Daten

Jede Anfrage geht zuerst durch einen kurzen Aufruf an Haiku, und **Verbessern** ruft Opus auf: Diese Aufrufe zählen zu deiner Nutzung. Alles läuft über deine eigene Claude-Code-Sitzung, ohne weiteren Server. Auf deinem Computer bleibt ein Protokoll, ohne den Text deiner Anfragen.

## Ausschalten oder entfernen

`/right-model` oder ein Klick auf den Punkt für die aktuelle Unterhaltung; `claude plugin uninstall right-model` für immer.

Die [englische Seite](../README.md) ist die vollständige Referenz.
