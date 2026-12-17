import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

type Envoi = { model: string; effort?: string | number }

// Tient lieu de moteur : `verdict` répond à la place de Haiku, `envois` garde
// ce qui serait parti au modèle.
function moteur(on: On) {
  const m = {
    verdict: '' as string,
    tris: 0,
    messages: [] as { role: 'user'; text: string; toolUses: [] }[],
    envois: [] as Envoi[],
    agents: [] as Record<string, unknown>[],
    contexte: undefined as readonly string[] | undefined,
    saisie: '',
    systeme: '',
    recu: '',
    boite: {} as Record<string, unknown>,
    fichiers: {} as Record<string, string>,
    pendantLeTri: () => {},
  }
  on('model.complete', (_, e) => {
    m.systeme = e.system ?? ''
    m.recu = e.prompt
    m.tris += 1
    m.pendantLeTri()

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
    m.saisie = e.text

    return { isFilled: true }
  })
  on('store.get', (_, e) => ({ value: m.boite[e.key] }) as never)
  on('store.set', (_, e) => {
    m.boite[e.key] = e.value

    return { value: undefined } as never
  })
  on('env.get', () => ({ value: 'C:/moi' }) as never)
  on('clock.now', () => ({ value: 0 }) as never)
  on('session.id', () => ({ value: 's1' }) as never)
  on('session.root', () => ({ value: 'C:\\dev' }) as never)
  // Le moteur passe les chemins à la façon de la machine.
  const chemin = (p: string) => p.replaceAll('\\', '/')
  on('fs.exists', (_, e) => ({ value: chemin(e.path) in m.fichiers }) as never)
  on('fs.read', (_, e) => ({ value: m.fichiers[chemin(e.path)] }) as never)
  on('fs.write', (_, e) => {
    m.fichiers[chemin(e.path)] = e.text

    return { value: undefined } as never
  })
  on('turn.complete', (_, e) => ({ text: e.answer }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  on('command.register', () => ({ value: { command: 'right-model' } }))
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

test('le bandeau montre le choix et sa pastille le coupe', async ($, on) => {
  const m = moteur(on)
  await demander($, m, tri('bref'))

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await bandeau($, surface)
    expect((await ui.find({ key: 'auto' }))?.text).toContain('Haiku')
    expect(await ui.find({ type: 'Text', text: /bas|low/ })).toBeDefined()
    await ui.unmount()
  }

  const ui = await bandeau($)
  await ui.press({ key: 'auto' })
  expect((await ui.find({ key: 'auto' }))?.text).toMatch(/Manuel|Manual/)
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

test('Améliorer lit la mémoire du projet et la conversation', async ($, on) => {
  const m = moteur(on)
  m.fichiers['C:/moi/.claude/projects/C--dev/memory/MEMORY.md'] = 'règle maison'
  m.messages = [{ role: 'user', text: 'message passé', toolUses: [] }]
  m.saisie = 'mon brouillon'
  m.verdict = JSON.stringify({ prompt: 'mieux' })
  const ui = await bandeau($)
  await ui.press({ key: 'ameliorer' })

  for (const morceau of ['règle maison', 'Utilisateur : message passé', 'mon brouillon'])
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

test('la langue suit les réglages du Mac, puis LANG s’il est donné', async ($, on) => {
  let lang: string | undefined
  on('env.get', (_, e) => ({ value: e.name === 'LANG' ? lang : undefined }) as never)
  on('process.run', () => ({ value: { exitCode: 0, stdout: '(\n    "fr-FR",\n    "en-US"\n)\n', stderr: '' } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'right-model' } }))
  const demarrer = () => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const texte = async () => ((await $.command.run({ command: 'right-model', args: '' } as never)) as { text: string }).text

  await demarrer()
  expect(await texte()).toContain('Choix automatique coupé')

  lang = 'en_US.UTF-8'
  await demarrer()
  expect(await texte()).toContain('selection: on')
})
