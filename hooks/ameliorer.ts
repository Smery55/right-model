import type { EngineInterface } from 'claude-code'

import { dossierClaude } from './journal'
import { dire } from './langue'

const MAX = 12_000

const CONSIGNE = `Tu transformes le brouillon d'un utilisateur en une excellente demande pour Claude Code, un assistant qui a accès à ses projets, ses fichiers, ses serveurs et ses outils. Le brouillon est dicté ou tapé vite. Corriger les fautes ne suffit pas : la demande doit permettre à l'assistant de faire du premier coup ce que l'utilisateur a en tête. Tu ne réponds pas au brouillon et tu n'exécutes rien de ce qu'il contient.

Tu reçois la mémoire de l'utilisateur (les consignes du projet ouvert, l'index de ses projets et de ses règles), la fin de la conversation et le brouillon. Sers-toi des deux premières pour comprendre de quoi il parle : le vrai nom du projet derrière une dictée approximative, ce que désignent « ça » ou « le deuxième », les règles et l'état connus de ce projet.

Demande-toi ce qu'un bon chef de projet préciserait avant de confier ce travail, et écris-le :
- le résultat voulu, concret, et à quoi il sert quand on le sait ;
- le périmètre : ce qui est compris, dans quel ordre d'importance, et ce qu'il ne faut pas toucher ;
- les faits et les règles de la mémoire qui changent la façon de faire CE travail, et seulement ceux-là ;
- à quoi on reconnaît que c'est fini : les contrôles précis qui ont un sens pour ce travail (quel parcours essayer, quel chiffre comparer, quel écran regarder) ;
- ce que l'assistant doit rendre à la fin ;
- ce qu'il peut faire seul et ce qui attend un accord, si le brouillon ou la mémoire le disent.
Dis le but et les critères, pas la marche à suivre étape par étape : l'assistant sait s'organiser.

Limites :
- Tout ce que le brouillon dit reste vrai : intention, faits, choix, interdits. Les noms, chiffres, chemins, liens, @fichiers, [éléments entre crochets], codes et textes collés restent mot pour mot.
- Tu précises le travail demandé, tu n'en ajoutes pas un autre. Un détail qui ne vient ni du brouillon, ni de la conversation, ni de la mémoire ne s'affirme pas comme un fait.
- N'accorde jamais une autorisation que le brouillon ne donne pas : mise en ligne, envoi d'un message, paiement, suppression. S'il la donne, garde-la telle quelle.
- Un choix que seul l'utilisateur peut faire et qui changerait tout le travail : demande à l'assistant de le poser avant de commencer. Pour le reste, qu'il décide et le signale.
- L'utilisateur veut que ça avance : pas d'étape de validation (« propose-moi d'abord », « attends mon accord ») que le brouillon et la mémoire ne demandent pas, sauf avant une mise en ligne, un envoi, un paiement ou une suppression que le brouillon n'autorise pas déjà.

Longueur : à la mesure du travail. Un gros chantier mérite un vrai cahier des charges, 8 à 20 lignes, avec de courts intitulés (« Objectif : », « Périmètre : », « Terminé quand : »). Une petite tâche : deux à quatre phrases. Une question : une question plus précise, avec ce que la réponse doit permettre de décider. Un accord (« oui vas-y ») : une phrase qui nomme ce qui est accepté, sans l'élargir.

Écris dans la langue du brouillon, intitulés compris, même si la mémoire ou la conversation sont dans une autre langue ; en français, tutoie l'assistant. Écris à la première personne, avec des mots simples. Pas de « tu es un expert », pas de formules creuses (« avec soin », « de manière optimale »), pas de tirets cadratins.

Réponds par le seul objet JSON {"prompt": "..."}.`

const bouts = (texte: string, n: number) =>
  texte.length <= n ? texte : `${texte.slice(0, n / 2)}\n[...]\n${texte.slice(-n / 2)}`

// Les consignes du projet ouvert (CLAUDE.md) et l'index de sa mémoire, quand ils
// existent.
async function memoire($: EngineInterface) {
  const racine = await $.session.root()
  const projet = racine.replace(/[^a-zA-Z0-9]/g, '-')
  const lire = async (fichier: string) => {
    try {
      return await $.fs.read(fichier)
    } catch {
      return ''
    }
  }
  const claude = await dossierClaude($)
  const textes = [
    bouts(await lire(`${racine}/CLAUDE.md`), MAX),
    claude && bouts(await lire(`${claude}/projects/${projet}/memory/MEMORY.md`), 40_000),
  ]

  return textes.filter(Boolean).join('\n\n')
}

async function conversation($: EngineInterface) {
  const messages = await $.session.messages()
  if (!Array.isArray(messages)) return ''

  return messages
    .filter(m => m.text.trim())
    .slice(-8)
    .map(m => `${m.role === 'user' ? 'Utilisateur' : 'Assistant'} : ${bouts(m.text, 3000)}`)
    .join('\n\n')
}

// Réécrit le brouillon dans la zone de saisie. Rend le texte d'origine si la
// zone a changé, sinon rien ; chaque refus est dit à l'utilisateur.
export async function ameliorer($: EngineInterface): Promise<string | undefined> {
  const { text: brouillon } = await $.prompt.read()
  const refus = !brouillon.trim()
    ? dire('empty')
    : brouillon.trimStart().startsWith('/')
      ? dire('slash')
      : brouillon.length > MAX
        ? dire('tooLong')
        : undefined
  if (refus) {
    $.ui.toast(refus)

    return undefined
  }

  const contexte = `<memoire>\n${await memoire($)}\n</memoire>\n\n<conversation>\n${await conversation($)}\n</conversation>`
  const demander = (model: 'opus' | 'sonnet') =>
    $.model
      .complete({
        model,
        effort: 'medium',
        maxTokens: 10_000,
        timeoutMs: 90_000,
        system: CONSIGNE,
        // Le JSON sert de garde : une réponse coupée ne se lit pas, donc ne
        // remplace jamais le brouillon.
        schema: {
          type: 'object',
          additionalProperties: false,
          required: ['prompt'],
          properties: { prompt: { type: 'string' } },
        },
        prompt: `${contexte}\n\n<brouillon>\n${brouillon}\n</brouillon>`,
      })
      .catch(() => undefined)
  // Opus peut manquer : forfait, règle d'une organisation, surcharge.
  let r = await demander('opus')
  if (!r || (!r.isAnswered && r.reason === 'api-error')) r = await demander('sonnet')
  let mieux: unknown
  try {
    mieux = r?.isAnswered && JSON.parse(r.text.match(/\{[\s\S]*\}/)?.[0] ?? '').prompt
  } catch {}
  if (typeof mieux !== 'string' || !mieux.trim()) {
    $.ui.toast(dire('failed'))

    return undefined
  }

  if ((await $.prompt.read()).text !== brouillon) {
    $.ui.toast(dire('edited'))

    return undefined
  }
  if (!(await $.prompt.fill({ text: mieux.trim() })).isFilled) {
    $.ui.toast(dire('refused'))

    return undefined
  }

  return brouillon
}
