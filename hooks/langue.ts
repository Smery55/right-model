import type { EngineInterface } from 'claude-code'

import { EN, LANGUES } from './textes'
import type { Textes } from './textes'

const SOURCE = JSON.stringify(EN)
let code = 'en'
let textes: Textes | undefined
let aEssaye = false

// « fr-CA » donne « fr », « zh-TW » donne « zh-Hant », « nn » donne « nb ».
function codeDe(langue: string) {
  const { language, script } = new Intl.Locale(langue).maximize()
  if (language === 'zh') return `zh-${script}`

  return language === 'no' || language === 'nn' ? 'nb' : language
}

const moteur = Intl.DateTimeFormat().resolvedOptions().locale

function adopter(langue: string) {
  try {
    code = codeDe(langue)
  } catch {
    code = codeDe(moteur) // code mal écrit
  }
  textes = LANGUES[code]
}

const estAuto = (reglage: unknown) => typeof reglage !== 'string' || reglage === 'auto'

// Au chargement du mod ; `suivrePoste` précise ensuite « auto ».
export const choisirLangue = (reglage: unknown) =>
  adopter(estAuto(reglage) ? moteur : String(reglage))

// Hors de Windows, le moteur des mods se dit « en-US » quelle que soit la langue
// du poste (vu sur un Mac en français) : on lit LANG, puis les réglages du Mac.
export async function suivrePoste($: EngineInterface, reglage: unknown) {
  if (!estAuto(reglage) || (await $.env.get('OS')) === 'Windows_NT') return
  const lang =
    (await $.env.get('LC_ALL')) || (await $.env.get('LC_MESSAGES')) || (await $.env.get('LANG')) || ''
  const trouve = /^[a-z]{2,3}(_[a-z]+)?(?=[.@]|$)/i.exec(lang)?.[0] // ni C ni POSIX
  if (trouve) return adopter(trouve.replace('_', '-'))

  const mac = await $.process
    .run(['/usr/bin/defaults', 'read', '-g', 'AppleLanguages'], { timeoutMs: 3000 })
    .catch(() => undefined)
  const premiere = mac?.exitCode === 0 && /[a-z]{2,3}(-[a-z0-9]+)*/i.exec(mac.stdout)?.[0]
  if (premiere) adopter(premiere)
}

export const dire = (cle: keyof Textes) => (textes ?? EN)[cle]

const estComplet = (t: unknown): t is Textes =>
  typeof t === 'object' &&
  t !== null &&
  Object.keys(EN).every(cle => {
    const texte = (t as Record<string, unknown>)[cle]
    return typeof texte === 'string' && texte.trim() !== ''
  })

// La traduction faite une fois sur ce poste, tant que l'anglais n'a pas changé.
export async function relireTraduction($: EngineInterface) {
  if (textes) return
  const garde = (await $.store.get('traduction')) as
    | { code: string; source: string; textes: unknown }
    | undefined
  if (garde?.code === code && garde.source === SOURCE && estComplet(garde.textes))
    textes = garde.textes
}

export const resteATraduire = () => !textes && !aEssaye

// Une langue absente de la table : traduite une seule fois, puis gardée. En cas
// d'échec l'anglais reste, et on réessaie à la prochaine session. Dit si les
// textes viennent de changer.
export async function traduire($: EngineInterface) {
  if (!resteATraduire()) return false
  aEssaye = true
  try {
    const r = await $.model.complete({
      model: 'sonnet',
      effort: 'low',
      maxTokens: 8000,
      timeoutMs: 60_000,
      system:
        'Translate the interface texts of a Claude Code add-on. “Effort” is how hard the AI model thinks. Keep the same keys, the symbol /, the word stats and the punctuation style; labels stay as short as in English. Reply with only the JSON object.',
      schema: {
        type: 'object',
        additionalProperties: false,
        required: Object.keys(EN),
        properties: Object.fromEntries(Object.keys(EN).map(cle => [cle, { type: 'string' }])),
      },
      prompt: `Target language (BCP 47 code): ${code}\n\n${SOURCE}`,
    })
    const lu: unknown = r.isAnswered && JSON.parse(r.text.match(/\{[\s\S]*\}/)?.[0] ?? '')
    if (!estComplet(lu)) return false
    textes = lu
    await $.store.set('traduction', { code, source: SOURCE, textes: lu })

    return true
  } catch (erreur) {
    $.ui.log(`textes non traduits en ${code} : ${String(erreur)}`, { to: 'debug' })

    return false
  }
}
