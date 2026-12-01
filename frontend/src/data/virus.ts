// Textos de virologia do painel do hero.
// // CONFERIR COM REFERÊNCIA
// Nada deste arquivo vem de docs/resumo_tcc.md. São descrições estruturais
// gerais da literatura de virologia e precisam ser conferidas pelo autor
// numa referência citável antes da publicação.

export type Virus = 'dengue' | 'chik';

export interface FichaVirus {
  nome: string;
  rotuloCurto: string; // usado no rótulo da lente do cursor
  familia: string; // CONFERIR COM REFERÊNCIA
  tamanho: string; // CONFERIR COM REFERÊNCIA
  superficie: string; // CONFERIR COM REFERÊNCIA
}

// CONFERIR COM REFERÊNCIA
export const vetor = 'Em órbita, o mosquito Aedes aegypti, vetor das duas doenças.';

export const virus: Record<Virus, FichaVirus> = {
  dengue: {
    nome: 'Dengue',
    rotuloCurto: 'Dengue: flavivírus',
    // CONFERIR COM REFERÊNCIA
    familia: 'Flaviviridae, gênero Orthoflavivirus',
    // CONFERIR COM REFERÊNCIA
    tamanho: 'cerca de 50 nm (partícula madura)',
    // CONFERIR COM REFERÊNCIA
    superficie:
      'Lisa e densa: 180 cópias da proteína E deitadas sobre o envelope, em 90 dímeros, com simetria icosaédrica.',
  },
  chik: {
    nome: 'Chikungunya',
    rotuloCurto: 'Chikungunya: alfavírus',
    // CONFERIR COM REFERÊNCIA
    familia: 'Togaviridae, gênero Alphavirus',
    // CONFERIR COM REFERÊNCIA
    tamanho: 'cerca de 70 nm',
    // CONFERIR COM REFERÊNCIA
    superficie:
      'Envelope com 80 espículas, cada uma um trímero de pares das proteínas E1 e E2, com simetria icosaédrica.',
  },
};
