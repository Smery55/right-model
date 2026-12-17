import type { EngineInterface } from 'claude-code'

import { dire } from './langue'
import { EFFORTS, MODELES, parmi, rang } from './reglages'

const JOURS_30 = 30 * 24 * 3600 * 1000

// Absent sur une machine sans dossier personnel (certains conteneurs) : on
// n'écrit alors rien, plutôt que dans le projet ouvert.
export async function dossierClaude($: EngineInterface) {
  const choisi = await $.env.get('CLAUDE_CONFIG_DIR')
  if (choisi) return choisi
  const maison = (await $.env.get('USERPROFILE')) || (await $.env.get('HOME'))

  return maison ? `${maison}/.claude` : undefined
}

// Un fichier par session : le moteur ne sait pas ajouter à la fin d'un fichier,
// et deux sessions qui réécriraient le même s'effaceraient l'une l'autre.
// Aucun texte de demande ici : la session et la date suffisent à la retrouver.
async function ecrire($: EngineInterface, ligne: Record<string, unknown>) {
  try {
    const dossier = await dossierClaude($)
    if (!dossier) return
    const fichier = `${dossier}/right-model/journal/${await $.session.id()}.jsonl`
    const avant = (await $.fs.exists(fichier)) ? await $.fs.read(fichier) : ''
    const date = new Date(await $.clock.now()).toISOString()
    await $.fs.write(fichier, `${avant}${JSON.stringify({ date, ...ligne })}\n`)
  } catch (erreur) {
    $.ui.log(`journal non écrit : ${String(erreur)}`, { to: 'debug' })
  }
}

// À la file : des sous-agents qui finissent ensemble liraient le même fichier
// et effaceraient la ligne l'un de l'autre.
let file: Promise<unknown> = Promise.resolve()
export function journaliser($: EngineInterface, ligne: Record<string, unknown>) {
  return (file = file.then(() => ecrire($, ligne)))
}

type Ligne = {
  date: string
  demande?: boolean
  modele?: string
  effort?: string
  correction?: string
  premiere?: boolean
  choisi?: { modele?: string; effort?: string }
}

async function lignesRecentes($: EngineInterface): Promise<Ligne[]> {
  const debut = (await $.clock.now()) - JOURS_30
  const claude = await dossierClaude($)
  const dossier = `${claude}/right-model/journal`
  if (!claude || !(await $.fs.exists(dossier))) return []
  const fichiers = (await $.fs.list(dossier)).filter(
    f => f.name.endsWith('.jsonl') && f.mtimeMs >= debut,
  )
  // Un fichier illisible (trop gros, effacé entre-temps) ne prive pas des autres.
  const contenus = await Promise.all(
    fichiers.map(f => $.fs.read(`${dossier}/${f.name}`).catch(() => '')),
  )

  return contenus
    .flatMap(texte => texte.split('\n'))
    .flatMap(ligne => {
      try {
        return [JSON.parse(ligne) as Ligne]
      } catch {
        return []
      }
    })
    .filter(ligne => Date.parse(ligne.date) >= debut)
}

// Ce que le mod a changé par rapport au sélecteur, sur 30 jours : des faits
// comptés, pas une économie supposée.
export async function bilan($: EngineInterface) {
  const lignes = await lignesRecentes($)
  const demandes = lignes.filter(l => l.demande && l.choisi)
  if (!demandes.length) return dire('noStats')

  const compter = (garde: (l: Ligne) => boolean) => {
    const n = demandes.filter(garde).length

    return `${n} (${Math.round((100 * n) / demandes.length)}%)`
  }
  const ecartEffort = (l: Ligne) => {
    const recu = parmi(EFFORTS, l.effort)
    const choisi = parmi(EFFORTS, l.choisi?.effort)

    return recu && choisi ? EFFORTS.indexOf(recu) - EFFORTS.indexOf(choisi) : 0
  }
  const estPlusLeger = (l: Ligne) => {
    const recu = parmi(MODELES, l.modele?.toLowerCase())
    const choisi = parmi(MODELES, l.choisi?.modele)

    return recu !== undefined && choisi !== undefined && rang(recu) < rang(choisi)
  }

  return [
    dire('last30'),
    `${dire('requests')}: ${demandes.length}`,
    `${dire('lighterModel')}: ${compter(estPlusLeger)}`,
    `${dire('lowerEffort')}: ${compter(l => ecartEffort(l) < 0)}`,
    `${dire('higherEffort')}: ${compter(l => ecartEffort(l) > 0)}`,
    `${dire('corrected')}: ${lignes.filter(l => l.correction && l.premiere).length}`,
  ].join('\n')
}
