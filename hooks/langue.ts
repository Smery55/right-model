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

// « auto », ou un code mal écrit dans les réglages : la langue du poste.
export function choisirLangue(reglage: unknown) {
  const poste = Intl.DateTimeFormat().resolvedOptions().locale
  try {
    code = codeDe(typeof reglage === 'string' && reglage !== 'auto' ? reglage : poste)
  } catch {
    code = codeDe(poste)
  }
  textes = LANGUES[code]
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
