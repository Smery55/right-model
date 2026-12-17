import type { EngineInterface } from 'claude-code'

// Français sur un poste en français, anglais partout ailleurs.
let francais = Intl.DateTimeFormat().resolvedOptions().locale.startsWith('fr')

// Le moteur des mods se dit souvent en anglais même sur un Mac réglé en français :
// on lit d'abord LANG (sauf C ou POSIX), puis la langue choisie dans les réglages du Mac.
export async function reglerLangue($: EngineInterface) {
  const lang = (await $.env.get('LC_ALL')) || (await $.env.get('LANG')) || ''
  if (/^[a-z]{2}_/i.test(lang)) {
    francais = lang.startsWith('fr')
    return
  }
  const r = await $.process.run(['defaults', 'read', '-g', 'AppleLanguages']).catch(() => undefined)
  if (r?.exitCode === 0) francais = /^\(?"?fr/.test(r.stdout.replace(/\s/g, ''))
}

export const dire = (en: string, fr: string) => (francais ? fr : en)
