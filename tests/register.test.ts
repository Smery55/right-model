import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { LANGUES } from '../hooks/textes'

type Envoi = { model: string; effort?: string | number }

// Tient lieu de moteur : `verdict` répond à la place de Haiku, `envois` garde
// ce qui serait parti au modèle.
function moteur(on: On) {
  const m = {
    verdict: '' as string,
    tris: 0,
    messages: [] as { role: 'user' | 'assistant'; text: string; toolUses: [] }[],
    envois: [] as Envoi[],
    agents: [] as Record<string, unknown>[],
    contexte: undefined as readonly string[] | undefined,
    saisie: '',
    sansZone: false,
    systeme: '',
    recu: '',
    modeles: [] as string[],
    refuses: [] as string[],
    toasts: [] as string[],
    boite: {} as Record<string, unknown>,
    fichiers: {} as Record<string, string>,
    pendantLeTri: () => {},
    session: 's1',
    heure: 0,
    maison: 'C:/moi' as string | undefined,
    config: undefined as string | undefined,
    commandes: [] as string[],
    env: {} as Record<string, string>,
    mac: undefined as string | undefined,
    illisibles: [] as string[],
  }
  on('model.complete', (_, e) => {
    m.systeme = e.system ?? ''
    m.recu = e.prompt
    m.tris += 1
    m.modeles.push(e.model)
    m.pendantLeTri()
    if (m.refuses.includes(e.model)) throw new Error('modèle interdit')

    return {
      value: m.verdict
        ? {
            isAnswered: true,
            text: m.verdict,
            usage: {
              input_tokens: 0,
              output_tokens: 0,
              cache_read_input_tokens: 0,
              cache_creation_input_tokens: 0,
            },
          }
        : { isAnswered: false, reason: 'aborted' },
    } as never
  })
  on('session.messages', () => ({ value: m.messages }) as never)
  on('prompt.submit', (_, e) => {
    m.contexte = e.context

    return { text: e.text }
  })
  on('prompt.read', () => ({ value: { text: m.saisie, cursor: 0 } }) as never)
  on('prompt.fill', (_, e) => {
    if (m.sansZone) return { isFilled: false }
    m.saisie = e.text

    return { isFilled: true }
  })
  on('store.get', (_, e) => ({ value: m.boite[e.key] }) as never)
  on('store.set', (_, e) => {
    m.boite[e.key] = e.value

    return { value: undefined } as never
  })
  on('env.get', (_, e) =>
    ({
      value: e.name === 'USERPROFILE' ? m.maison : e.name === 'CLAUDE_CONFIG_DIR' ? m.config : m.env[e.name],
    }) as never,
  )
  on('clock.now', () => ({ value: m.heure }) as never)
  on('clock.after', () => ({ value: undefined }) as never)
  on('session.id', () => ({ value: m.session }) as never)
  on('session.root', () => ({ value: 'C:\\dev' }) as never)
  // Le moteur passe les chemins à la façon de la machine.
  const chemin = (p: string) => p.replaceAll('\\', '/')
  on('fs.exists', (_, e) =>
    ({ value: Object.keys(m.fichiers).some(f => f.startsWith(chemin(e.path))) }) as never,
  )
  on('fs.list', (_, e) =>
    ({
      value: Object.keys(m.fichiers)
        .filter(f => f.startsWith(`${chemin(e.path)}/`))
        .map(f => ({ name: f.split('/').at(-1), kind: 'file', size: 1, mtimeMs: m.heure, isLink: false })),
    }) as never,
  )
  on('fs.read', (_, e) => {
    const texte = m.fichiers[chemin(e.path)]
    if (texte === undefined || m.illisibles.includes(chemin(e.path))) throw new Error('ENOENT')

    return { value: texte } as never
  })
  on('fs.write', (_, e) => {
    m.fichiers[chemin(e.path)] = e.text

    return { value: undefined } as never
  })
  on('turn.complete', (_, e) => ({ text: e.answer }) as never)
  on('ui.toast', (_, e) => {
    m.toasts.push(e.text)

    return { value: undefined } as never
  })
  on('process.run', () => {
    if (m.mac === undefined) throw new Error('commande absente')

    return { value: { exitCode: 0, stdout: m.mac, stderr: '' } } as never
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }) as never)
  on('command.register', (_, e) => {
    m.commandes.push(`${e.name} : ${e.description}`)

    return { value: { command: e.name } }
  })
  on('turn.step', async function* (_, e) {
    m.envois.push({ model: e.model, effort: e.effort })

    return {
      turnId: e.turnId,
      index: e.index,
      answer: '',
      toolUses: [],
      stopReason: 'end_turn',
    } as never
  })
  on('agent.spawn', (_, e) => {
    m.agents.push({ ...e })

    return { model: e.model ?? e.parentModel, agentId: 'a1' }
  })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('tool.call', () => ({ result: {} }) as never)

  return m
}

const tri = (genre: string, modele = 'aucun', effort = 'aucun', sous_agents = false) =>
  JSON.stringify({ genre, sous_agents, modele, effort })

const bandeau = ($: Engine, surface = 'desktop') =>
  $.ui.mount({
    plugin: 'right-model',
    component: 'AbovePrompt',
    surface,
    props: { hasSurvey: false, bodyColumns: 80 },
  } as never)

async function demander(
  $: Engine,
  m: ReturnType<typeof moteur>,
  verdict: string,
  { turnId, model = 'claude-opus-5-5' }: { turnId?: string; model?: string } = {},
) {
  m.verdict = verdict
  await $.prompt.submit({
    text: 'une demande',
    wait: false,
    origin: { kind: 'composer' },
    ...(turnId ? { turnId } : {}),
  } as never)
  await $.turn.start({ text: 'une demande', turnId: 't' } as never)
  const flux = $.turn.step({
    turnId: 't',
    index: 0,
    model,
    effort: 'xhigh',
    messageCount: 1,
  })
  for await (const _ of flux);
  m.messages = [{ role: 'user', text: 'une demande', toolUses: [] }]

  return m.envois.at(-1)
}

test('la première demande choisit le modèle, la suite ne fait que monter', async ($, on) => {
  const m = moteur(on)

  expect(await demander($, m, tri('bref'))).toEqual({ model: 'haiku', effort: 'low' })
  expect(await demander($, m, tri('suite'))).toEqual({ model: 'haiku', effort: 'low' })
  expect(await demander($, m, tri('difficile'))).toEqual({
    model: 'claude-opus-5-5',
    effort: 'xhigh',
  })
  expect(await demander($, m, tri('bref'))).toEqual({
    model: 'claude-opus-5-5',
    effort: 'low',
  })
})

test('le modèle du sélecteur est un plafond', async ($, on) => {
  const m = moteur(on)

  expect(
    await demander($, m, tri('difficile'), { model: 'claude-sonnet-5-5' }),
  ).toEqual({ model: 'claude-sonnet-5-5', effort: 'xhigh' })
})

test('une demande explicite l’emporte, puis s’efface', async ($, on) => {
  const m = moteur(on)

  expect(await demander($, m, tri('courant', 'fable', 'max'))).toEqual({
    model: 'fable',
    effort: 'max',
  })
  expect(await demander($, m, tri('courant'))).toEqual({
    model: 'claude-opus-5-5',
    effort: 'medium',
  })
})

test('un mot glissé pendant le travail ne baisse pas l’effort', async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('difficile'))

  expect((await demander($, m, tri('bref'), { turnId: 't' }))?.effort).toBe('xhigh')
})

test('sans réponse du tri, la session garde ses réglages', async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('bref'))

  for (const panne of ['', 'pas du JSON', tri('inconnu')])
    expect(await demander($, m, panne)).toEqual({
      model: 'claude-opus-5-5',
      effort: 'xhigh',
    })
})

test('un sous-agent reçoit son réglage, sauf s’il en a déjà un', async ($, on) => {
  const m = moteur(on)
  const agent = {
    tool_use_id: 'x',
    description: 'd',
    prompt: 'p',
    subagentType: 'general-purpose',
    parentModel: 'claude-opus-5-5',
    background: false,
    fork: false,
  }
  // Le moteur donne à un agent l'effort par défaut de son modèle.
  const etape = async (agentId: string) => {
    const flux = $.turn.step({
      turnId: 'ta',
      index: 0,
      model: 'claude-sonnet-5-5',
      effort: 'high',
      messageCount: 1,
      agentId,
    })
    for await (const _ of flux);

    return m.envois.at(-1)?.effort
  }
  await demander($, m, tri('courant'))

  await $.agent.spawn(agent as never)
  await $.turn.start({ text: 'p', turnId: 'ta', agentId: 'a1' })
  expect(m.agents.at(-1)?.model).toBe('sonnet')
  expect(await etape('a1')).toBe('medium')
  expect(await etape('a2')).toBe('high')

  m.verdict = tri('difficile')
  await $.agent.spawn({ ...agent, parentModel: 'claude-sonnet-5-5' } as never)
  expect(m.agents.at(-1)?.model).toBeUndefined()

  const tris = m.tris
  await $.agent.spawn({ ...agent, model: 'haiku' } as never)
  expect(m.agents.at(-1)?.model).toBe('haiku')
  await $.agent.spawn({ ...agent, subagentType: 'impeccable-documenter' } as never)
  expect(m.agents.at(-1)?.model).toBeUndefined()
  await $.tool.call({
    tool: 'Agent',
    description: 'd',
    prompt: 'p',
    effort: 'max',
    tool_use_id: 'y',
  } as never)
  await $.agent.spawn({ ...agent, tool_use_id: 'y' } as never)
  expect(m.agents.at(-1)?.model).toBeUndefined()
  expect(m.tris).toBe(tris)
})

test('/right-model coupe le choix automatique', async ($, on) => {
  const m = moteur(on)
  await $.command.run({ command: 'right-model', args: '' } as never)

  expect(await demander($, m, tri('bref'))).toEqual({
    model: 'claude-opus-5-5',
    effort: 'xhigh',
  })
  expect(m.tris).toBe(0)
})

test('le bandeau montre le choix et sa pastille le coupe', { options: { language: 'en' } }, async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('bref'))

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await bandeau($, surface)
    expect((await ui.find({ key: 'auto' }))?.text).toContain('Haiku')
    expect(await ui.find({ type: 'Text', text: /low/ })).toBeDefined()
    await ui.unmount()
  }

  const ui = await bandeau($)
  await ui.press({ key: 'auto' })
  expect((await ui.find({ key: 'auto' }))?.text).toContain('Manual')
  expect((await demander($, m, tri('bref')))?.model).toBe('claude-opus-5-5')
  await ui.unmount()
})

test('un gros chantier découpable part avec la note, pas les autres', async ($, on) => {
  const m = moteur(on)

  await demander($, m, tri('difficile', 'aucun', 'aucun', true))
  expect(m.contexte?.[0]).toContain('subagents')
  await demander($, m, tri('difficile'))
  expect(m.contexte).toBeUndefined()
  await demander($, m, tri('bref', 'aucun', 'aucun', true))
  expect(m.contexte).toBeUndefined()
})

test('Améliorer réécrit le brouillon, Annuler le rend', async ($, on) => {
  const m = moteur(on)
  const ui = await bandeau($)
  m.saisie = 'fé le truc'
  m.verdict = JSON.stringify({ prompt: 'Fais le truc.' })

  await ui.press({ key: 'ameliorer' })
  expect(m.saisie).toBe('Fais le truc.')
  await ui.press({ key: 'annuler' })
  expect(m.saisie).toBe('fé le truc')
  expect(await ui.find({ key: 'annuler' })).toBeUndefined()
  await ui.unmount()
})

test('Améliorer ne perd jamais le brouillon', async ($, on) => {
  const m = moteur(on)
  const ui = await bandeau($)

  for (const panne of ['', '{"prompt": "Fais le tr', '{"prompt": " "}']) {
    m.saisie = 'mon texte'
    m.verdict = panne
    await ui.press({ key: 'ameliorer' })
    expect(m.saisie).toBe('mon texte')
  }

  m.verdict = JSON.stringify({ prompt: 'autre' })
  m.pendantLeTri = () => {
    m.saisie = 'mon texte, complété'
  }
  await ui.press({ key: 'ameliorer' })
  expect(m.saisie).toBe('mon texte, complété')

  const tris = m.tris
  for (const refuse of ['', '/right-model', 'a'.repeat(12_001)]) {
    m.saisie = refuse
    await ui.press({ key: 'ameliorer' })
    expect(m.saisie).toBe(refuse)
  }
  expect(m.tris).toBe(tris)
  await ui.unmount()
})

const commander = async ($: Engine, args: string) =>
  (await $.command.run({ command: 'right-model', args } as never)).text

test('/right-model improve réécrit le brouillon dans la zone, Annuler le rend', async ($, on) => {
  const m = moteur(on)
  m.verdict = JSON.stringify({ prompt: 'Fais le TRUC.' })

  expect(await commander($, 'Improve fé le TRUC\nvite')).toContain('✦')
  expect(m.recu).toContain('<brouillon>\nfé le TRUC\nvite\n</brouillon>')
  expect(m.saisie).toBe('Fais le TRUC.')
  const ui = await bandeau($)
  await ui.press({ key: 'annuler' })
  expect(m.saisie).toBe('fé le TRUC\nvite')
  await ui.unmount()
})

test('/right-model improve ne perd jamais un texte', async ($, on) => {
  const m = moteur(on)
  expect(await commander($, 'improve mon texte')).toContain('mon texte') // aucune réponse
  expect(await commander($, 'improve /clear')).toContain('/clear')

  m.verdict = JSON.stringify({ prompt: 'mieux' })
  m.saisie = 'tapé entre-temps'
  expect(await commander($, 'improve mon texte')).toBe('mieux')
  expect(m.saisie).toBe('tapé entre-temps')
  m.saisie = ''
  m.sansZone = true
  expect(await commander($, 'improve mon texte')).toBe('mieux')

  const tris = m.tris
  expect(await commander($, 'improve')).not.toContain('✦')
  expect(m.tris).toBe(tris)
})

test('après /right-model improve, la première demande choisit encore le modèle', async ($, on) => {
  const m = moteur(on)
  m.verdict = JSON.stringify({ prompt: 'mieux' })
  await commander($, 'improve mon texte')
  m.messages = [{ role: 'user', text: '/right-model improve mon texte', toolUses: [] }]
  expect(await demander($, m, tri('bref'))).toEqual({ model: 'haiku', effort: 'low' })

  // En cours de conversation, elle ne fait pas redescendre le modèle.
  await demander($, m, tri('exigeant'))
  m.verdict = JSON.stringify({ prompt: 'mieux' })
  await commander($, 'improve la suite')
  expect((await demander($, m, tri('bref')))?.model).toBe('claude-opus-5-5')
})

test('Améliorer lit la mémoire du projet et la conversation', async ($, on) => {
  const m = moteur(on)
  m.fichiers['C:/moi/.claude/projects/C--dev/memory/MEMORY.md'] = 'règle maison'
  m.fichiers['C:/dev/CLAUDE.md'] = 'consigne du projet'
  m.messages = [{ role: 'user', text: 'message passé', toolUses: [] }]
  m.saisie = 'mon brouillon'
  m.verdict = JSON.stringify({ prompt: 'mieux' })
  const ui = await bandeau($)
  await ui.press({ key: 'ameliorer' })

  for (const morceau of ['règle maison', 'consigne du projet', 'Utilisateur : message passé', 'mon brouillon'])
    expect(m.recu).toContain(morceau)
  await ui.unmount()
})

test('Plus fort et Plus léger corrigent le travail en cours et instruisent le tri', async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('courant'))
  const ui = await bandeau($)

  await ui.press({ key: 'plus' })
  expect((await demander($, m, tri('suite')))?.effort).toBe('high')
  expect(m.boite.corrections).toEqual([{ demande: 'une demande', genre: 'exigeant' }])
  expect(m.systeme).toContain('"une demande" : exigeant')

  await ui.press({ key: 'moins' })
  await ui.press({ key: 'moins' })
  expect((await demander($, m, tri('suite')))?.effort).toBe('low')
  expect(m.boite.corrections).toEqual([{ demande: 'une demande', genre: 'bref' }])
  expect(await ui.find({ key: 'moins' })).toBeUndefined()
  await ui.unmount()
})

test('chaque tour laisse une ligne au journal, sans le texte de la demande', async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('courant'))
  for (let i = 0; i < 2; i++)
    await $.turn.complete({ turnId: 't', answer: 'fini', reason: 'answer', durationMs: 5 } as never)

  const lignes = m.fichiers['C:/moi/.claude/right-model/journal/s1.jsonl']?.trim().split('\n') ?? []
  expect(lignes.length).toBe(2)
  expect(JSON.parse(lignes[1] ?? '')).toMatchObject({ genre: 'courant', effort: 'medium', duree: 5 })
  expect(lignes.join()).not.toContain('une demande')
})

test('chaque langue a tous ses textes', () => {
  const cles = Object.keys(LANGUES.en ?? {})
  for (const [code, textes] of Object.entries(LANGUES)) {
    expect(new Intl.Locale(code).language).toBe(code.split('-')[0])
    expect(Object.keys(textes)).toEqual(cles)
    expect(Object.values(textes).filter(t => !t.trim())).toEqual([])
  }
})

for (const [language, attendu] of [
  ['ja', '改善'],
  ['pt-BR', 'Melhorar'],
  ['zh-TW', '改進'],
  ['nn', 'Forbedre'],
] as const)
  test(`l’interface s’affiche en ${language}`, { options: { language } }, async ($, on) => {
    moteur(on)
    const ui = await bandeau($)
    expect((await ui.find({ key: 'ameliorer' }))?.text).toContain(attendu)
    await ui.unmount()
  })

test('une langue absente est traduite une fois, après la réponse', { options: { language: 'ka' } }, async ($, on) => {
  const m = moteur(on)
  const finir = () =>
    $.turn.complete({ turnId: 't', answer: 'fini', reason: 'answer', durationMs: 5 } as never)
  const ui = await bandeau($)
  const lire = async () => (await ui.find({ key: 'ameliorer' }))?.text

  await demander($, m, tri('courant'))
  expect(await lire()).toContain('Improve')
  m.verdict = JSON.stringify({ ...LANGUES.en, improve: 'გაუმჯობესება' })
  await finir()
  expect(m.recu).toContain('ka')
  expect(await lire()).toContain('გაუმჯობესება')
  expect(m.boite.traduction).toMatchObject({ code: 'ka' })
  const appels = m.tris
  await finir()
  expect(m.tris).toBe(appels)
  await ui.unmount()
})

test('une traduction incomplète laisse l’anglais', { options: { language: 'ka' } }, async ($, on) => {
  const m = moteur(on)
  m.verdict = JSON.stringify({ improve: 'x' })
  await $.turn.complete({ turnId: 't', answer: 'fini', reason: 'answer', durationMs: 5 } as never)

  expect(m.tris).toBe(1)
  expect(m.boite.traduction).toBeUndefined()
})

test('le profil change le modèle et l’effort', { options: { profile: 'savings' } }, async ($, on) => {
  const m = moteur(on)
  expect(await demander($, m, tri('courant'))).toEqual({ model: 'sonnet', effort: 'medium' })
})

test('le profil « quality » réfléchit plus', { options: { profile: 'quality' } }, async ($, on) => {
  const m = moteur(on)
  expect(await demander($, m, tri('courant'))).toEqual({ model: 'claude-opus-5-5', effort: 'high' })
})

test('Haiku interdit : la demande part avec les réglages de la session', async ($, on) => {
  const m = moteur(on)
  m.refuses = ['haiku']
  expect(await demander($, m, tri('bref'))).toEqual({ model: 'claude-opus-5-5', effort: 'xhigh' })
})

test('sans Opus, Améliorer passe par Sonnet', async ($, on) => {
  const m = moteur(on)
  m.refuses = ['opus']
  m.saisie = 'brouillon'
  m.verdict = JSON.stringify({ prompt: 'mieux' })
  const ui = await bandeau($)
  await ui.press({ key: 'ameliorer' })
  expect(m.modeles).toEqual(['opus', 'sonnet'])
  expect(m.saisie).toBe('mieux')
  await ui.unmount()
})

test('/right-model stats compte ce qui a changé, sans couper le mod', { options: { language: 'en' } }, async ($, on) => {
  const m = moteur(on)
  const stats = async () =>
    (await $.command.run({ command: 'right-model', args: 'stats' } as never)).text
  const finir = () =>
    $.turn.complete({ turnId: 't', answer: 'fini', reason: 'answer', durationMs: 5 } as never)

  expect(await stats()).toContain('Nothing recorded')
  await demander($, m, tri('bref'))
  await finir()
  await $.turn.start({ text: 'un agent a fini', turnId: 't2' } as never)
  await finir() // un tour que l'utilisateur n'a pas demandé
  await demander($, m, tri('difficile'))
  await finir()

  const texte = await stats()
  expect(texte).toContain('Requests: 2')
  expect(texte).toContain('Lighter model than the one you picked: 1 (50%)')
  expect(texte).toContain('Lower effort than the one you picked: 1 (50%)')
  expect(texte).toContain('Higher effort than the one you picked: 0 (0%)')
  expect((await demander($, m, tri('bref')))?.effort).toBe('low')
  expect(await stats()).toContain('Corrected by you: 0')
})

const finir = ($: Engine, agentId?: string) =>
  $.turn.complete({
    turnId: 't',
    answer: 'fini',
    reason: 'answer',
    durationMs: 5,
    ...(agentId ? { agentId } : {}),
  } as never)
const stats = async ($: Engine) =>
  (await $.command.run({ command: 'right-model', args: ' Stats ' } as never)).text
const enAnglais = { options: { language: 'en' } }
const JOURNAL = 'C:/moi/.claude/right-model/journal'

test('la commande est déclarée dans la langue de l’interface', { options: { language: 'de' } }, async ($, on) => {
  const m = moteur(on)
  await $.session.start({ cwd: 'C:/dev' } as never)
  expect(m.commandes[0]).toMatch(/^right-model : Automatische/)
})

test('un mot inconnu après la commande ne coupe rien', async ($, on) => {
  const m = moteur(on)
  await $.command.run({ command: 'right-model', args: 'statistiques' } as never)
  expect((await demander($, m, tri('bref')))?.effort).toBe('low')
})

test('la traduction gardée sert aux sessions suivantes, sans nouvel appel', { options: { language: 'ka' } }, async ($, on) => {
  const m = moteur(on)
  m.boite.traduction = {
    code: 'ka',
    source: JSON.stringify(LANGUES.en),
    textes: { ...LANGUES.en, improve: 'გაუმჯობესება' },
  }
  await $.session.start({ cwd: 'C:/dev' } as never)
  await finir($)
  const ui = await bandeau($)
  expect((await ui.find({ key: 'ameliorer' }))?.text).toContain('გაუმჯობესება')
  expect(m.tris).toBe(0)
  await ui.unmount()
})

test('une autre conversation repart de zéro', async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('bref'))
  await finir($)
  m.session = 's2' // `/resume` d'une conversation déjà commencée
  expect(await demander($, m, tri('bref'))).toEqual({ model: 'claude-opus-5-5', effort: 'low' })
  expect(m.recu).not.toContain('fini')
})

test('des tours qui finissent ensemble gardent chacun leur ligne', async ($, on) => {
  const m = moteur(on)
  await Promise.all(['a', 'b', 'c', 'd'].map(a => finir($, a)))
  expect(m.fichiers[`${JOURNAL}/s1.jsonl`]?.trim().split('\n').length).toBe(4)
})

test('le journal suit CLAUDE_CONFIG_DIR, et ne s’écrit pas sans dossier personnel', async ($, on) => {
  const m = moteur(on)
  m.maison = undefined
  await finir($)
  expect(Object.keys(m.fichiers)).toEqual([])
  m.config = 'D:/reglages'
  await finir($)
  expect(Object.keys(m.fichiers)).toEqual(['D:/reglages/right-model/journal/s1.jsonl'])
})

test('le bilan oublie ce qui a plus de 30 jours et survit à un fichier illisible', enAnglais, async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('bref'))
  await finir($)
  m.fichiers[`${JOURNAL}/gros.jsonl`] = 'x'
  m.illisibles = [`${JOURNAL}/gros.jsonl`]
  expect(await stats($)).toContain('Requests: 1')
  m.heure = 31 * 24 * 3600 * 1000
  expect(await stats($)).toContain('Nothing recorded')
})

test('une demande tapée pendant un tour est comptée aussi', enAnglais, async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('courant'))
  m.verdict = tri('courant')
  await $.prompt.submit({ text: 'et aussi', wait: false, origin: { kind: 'composer' }, turnId: 't' } as never)
  await finir($)
  await $.turn.start({ text: 'et aussi', turnId: 't2' } as never)
  await finir($)
  expect(await stats($)).toContain('Requests: 2')
})

test('une demande corrigée trois fois compte pour une', enAnglais, async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('courant'))
  await finir($)
  const ui = await bandeau($)
  for (const key of ['plus', 'plus', 'moins']) await ui.press({ key })
  expect(await stats($)).toContain('Corrected by you: 1')
  await ui.unmount()
})

for (const [profile, attendu] of [
  [undefined, 'sonnet'],
  ['savings', 'haiku'],
  ['quality', 'opus'],
] as const)
  test(`le profil ${profile ?? 'par défaut'} règle aussi les sous-agents`, { options: profile ? { profile } : {} }, async ($, on) => {
    const m = moteur(on)
    m.verdict = tri('courant')
    await $.agent.spawn({
      tool_use_id: 'x',
      description: 'd',
      prompt: 'p',
      subagentType: 'general-purpose',
      parentModel: 'claude-opus-5-5',
      background: false,
      fork: false,
    } as never)
    expect(m.agents.at(-1)?.model).toBe(attendu)
  })

for (const [nom, env, mac, attendu] of [
  ['les réglages du Mac', {}, '(\n    "fr-FR",\n    "en-US"\n)\n', 'Améliorer'],
  ['LANG avant les réglages du Mac', { LANG: 'pt_BR.UTF-8' }, '(\n    "fr-FR"\n)\n', 'Melhorar'],
  ['les réglages du Mac quand LANG vaut C', { LANG: 'C.UTF-8' }, '(\n    "zh-Hant-TW"\n)\n', '改進'],
] as const)
  test(`hors de Windows, la langue suit ${nom}`, async ($, on) => {
    const m = moteur(on)
    m.env = env
    m.mac = mac
    await $.session.start({ cwd: '/' } as never)
    const ui = await bandeau($)
    expect((await ui.find({ key: 'ameliorer' }))?.text).toContain(attendu)
    await ui.unmount()
  })

test('une langue choisie l’emporte sur celle du poste', { options: { language: 'de' } }, async ($, on) => {
  const m = moteur(on)
  m.env = { LANG: 'pt_BR.UTF-8' }
  await $.session.start({ cwd: '/' } as never)
  const ui = await bandeau($)
  expect((await ui.find({ key: 'ameliorer' }))?.text).toContain('Verbessern')
  await ui.unmount()
})
