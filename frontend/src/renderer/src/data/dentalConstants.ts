export const FDI_UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11]
export const FDI_UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28]
export const FDI_LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38]
export const FDI_LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41]
export const ALL_FDI_TEETH = [
  ...FDI_UPPER_RIGHT,
  ...FDI_UPPER_LEFT,
  ...FDI_LOWER_RIGHT,
  ...FDI_LOWER_LEFT
]

export const MEDICATION_CATALOG: Array<{
  medication: string
  defaultDosage: string
  defaultFrequency: string
  defaultDuration: string
  defaultInstructions: string
  classTag: 'PENICILLIN' | 'NSAID' | 'ANALGESIC' | 'ANTISEPTIC' | 'OTHER'
}> = [
  {
    medication: 'Amoxicilline 1 g',
    defaultDosage: '1 comprimé',
    defaultFrequency: '2 fois / jour',
    defaultDuration: '7 jours',
    defaultInstructions: 'À prendre matin et soir.',
    classTag: 'PENICILLIN'
  },
  {
    medication: 'Amoxicilline + Acide clavulanique 1 g',
    defaultDosage: '1 sachet',
    defaultFrequency: '2 fois / jour',
    defaultDuration: '7 jours',
    defaultInstructions: 'Au début des repas.',
    classTag: 'PENICILLIN'
  },
  {
    medication: 'Clindamycine 300 mg',
    defaultDosage: '1 gélule',
    defaultFrequency: '3 fois / jour',
    defaultDuration: '6 jours',
    defaultInstructions: 'Alternative en cas d’allergie aux pénicillines.',
    classTag: 'OTHER'
  },
  {
    medication: 'Métronidazole 500 mg',
    defaultDosage: '1 comprimé',
    defaultFrequency: '3 fois / jour',
    defaultDuration: '7 jours',
    defaultInstructions: 'Éviter toute boisson alcoolisée.',
    classTag: 'OTHER'
  },
  {
    medication: 'Ibuprofène 400 mg',
    defaultDosage: '1 comprimé',
    defaultFrequency: '3 fois / jour si douleur',
    defaultDuration: '4 jours',
    defaultInstructions: 'Au cours du repas.',
    classTag: 'NSAID'
  },
  {
    medication: 'Paracétamol 1000 mg',
    defaultDosage: '1 comprimé',
    defaultFrequency: 'Toutes les 6h si douleur',
    defaultDuration: '4 jours',
    defaultInstructions: 'Maximum 3 g / jour.',
    classTag: 'ANALGESIC'
  },
  {
    medication: 'Chlorhexidine 0,12 % (Bain de bouche)',
    defaultDosage: '15 ml pur',
    defaultFrequency: '2 fois / jour après brossage',
    defaultDuration: '7 jours',
    defaultInstructions: 'Ne pas rincer à l’eau après utilisation.',
    classTag: 'ANTISEPTIC'
  }
]
