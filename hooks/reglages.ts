export type Modele = 'haiku' | 'sonnet' | 'opus' | 'fable'
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'
export type Genre = 'bref' | 'courant' | 'exigeant' | 'difficile'
export type Reglage = { modele: Modele; effort: Effort }
export type Profil = 'savings' | 'balanced' | 'quality'

// Le tableau à modifier pour changer la politique. Le modèle choisi dans le
// sélecteur de l'app reste le plafond : « fable » avec Opus choisi donne Opus.
export const REGLAGES: Record<
  Profil,
  Record<Genre, { conversation: Reglage; agent: Reglage }>
> = {
  savings: {
    bref: {
      conversation: { modele: 'haiku', effort: 'low' },
      agent: { modele: 'haiku', effort: 'low' },
    },
    courant: {
      conversation: { modele: 'sonnet', effort: 'medium' },
      agent: { modele: 'haiku', effort: 'medium' },
    },
    exigeant: {
      conversation: { modele: 'opus', effort: 'medium' },
      agent: { modele: 'sonnet', effort: 'medium' },
    },
    difficile: {
      conversation: { modele: 'opus', effort: 'high' },
      agent: { modele: 'sonnet', effort: 'high' },
    },
  },
  balanced: {
    bref: {
      conversation: { modele: 'haiku', effort: 'low' },
      agent: { modele: 'haiku', effort: 'low' },
    },
    courant: {
      conversation: { modele: 'opus', effort: 'medium' },
      agent: { modele: 'sonnet', effort: 'medium' },
    },
    exigeant: {
      conversation: { modele: 'opus', effort: 'high' },
      agent: { modele: 'sonnet', effort: 'high' },
    },
    difficile: {
      conversation: { modele: 'fable', effort: 'xhigh' },
      agent: { modele: 'opus', effort: 'high' },
    },
  },
  quality: {
    bref: {
      conversation: { modele: 'sonnet', effort: 'low' },
      agent: { modele: 'sonnet', effort: 'low' },
    },
    courant: {
      conversation: { modele: 'opus', effort: 'high' },
      agent: { modele: 'opus', effort: 'medium' },
    },
    exigeant: {
      conversation: { modele: 'opus', effort: 'xhigh' },
      agent: { modele: 'opus', effort: 'high' },
    },
    difficile: {
      conversation: { modele: 'fable', effort: 'xhigh' },
      agent: { modele: 'opus', effort: 'xhigh' },
    },
  },
}

export const MODELES: readonly Modele[] = ['haiku', 'sonnet', 'opus', 'fable']
export const EFFORTS: readonly Effort[] = ['low', 'medium', 'high', 'xhigh', 'max']

export const famille = (id: string) => MODELES.find(m => id.includes(m))
export const rang = (m: Modele) => MODELES.indexOf(m)
export const parmi = <T extends string>(liste: readonly T[], v: unknown) =>
  liste.find(un => un === v)
