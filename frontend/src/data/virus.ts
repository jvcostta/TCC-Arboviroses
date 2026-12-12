// Textos de virologia do painel do hero.
// // CONFERIR COM REFERÊNCIA
// Nada deste arquivo vem de docs/resumo_tcc.md. São descrições estruturais
// gerais da literatura de virologia e precisam ser conferidas pelo autor
// numa referência citável antes da publicação.

export type Virus = 'dengue' | 'chik';

export interface FichaVirus {
  nome: string;
  rotuloCurto: string; // usado no rótulo da lente do cursor
}

export const virus: Record<Virus, FichaVirus> = {
  dengue: {
    nome: 'Dengue',
    rotuloCurto: 'Dengue: flavivírus',
  },
  chik: {
    nome: 'Chikungunya',
    rotuloCurto: 'Chikungunya: alfavírus',
  },
};
