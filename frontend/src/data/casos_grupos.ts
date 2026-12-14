// Grupos dos casos reais do /testar (docs/casos_reais.json), com o que esperar e por quê.
// As explicações usam as direções do SHAP e a sazonalidade descritas no resumo
// (§10: a Dengue concentra ~65% dos casos em março e abril; a Chikungunya predomina
// de julho a outubro; §12.2: artralgia e artrite empurram para Chikungunya; vômito,
// náusea e dor retro-orbital, para Dengue) e os sinais de cada caso.
import { chikPerdidas } from './resultados';

export interface GrupoCasos {
  cenario: string;
  titulo: string;
  /** classe que o modelo deve devolver no limiar 0,56 */
  esperado: 'Dengue' | 'Chikungunya';
  acerta: boolean;
  /** quando o grupo mistura acerto e erro, o desfecho escrito por extenso */
  desfecho?: string;
  porque: string;
}

export const gruposCasos: GrupoCasos[] = [
  {
    cenario: 'acerto_dengue',
    titulo: 'Dengue, e o modelo acerta',
    esperado: 'Dengue',
    acerta: true,
    porque: 'Vômito, sem dor nas articulações, com início em março ou abril, o pico da Dengue.',
  },
  {
    cenario: 'acerto_chik',
    titulo: 'Chikungunya, e o modelo acerta',
    esperado: 'Chikungunya',
    acerta: true,
    porque: 'Artralgia presente (e artrite no caso 6), o sinal que mais pesa para Chikungunya.',
  },
  {
    cenario: 'chik_como_dengue',
    titulo: 'Chikungunya classificada como Dengue',
    esperado: 'Dengue',
    acerta: false,
    porque: `Só febre e mialgia, comuns às duas doenças, sem dor nas articulações e em março ou abril. É o erro mais frequente: ${chikPerdidas.em056} das Chikungunyas no limiar 0,56.`,
  },
  {
    cenario: 'dengue_como_chik',
    titulo: 'Dengue classificada como Chikungunya',
    esperado: 'Chikungunya',
    acerta: false,
    porque: 'Artrite (caso 9) ou artralgia (caso 10), fora do pico da Dengue: o sinal articular puxa para Chikungunya.',
  },
  {
    cenario: 'faixa_incerta',
    titulo: 'Empate técnico',
    esperado: 'Chikungunya',
    acerta: false,
    desfecho: 'os dois casos: acerta o 11 e erra o 12',
    porque: 'Sinais que apontam para lados opostos deixam a probabilidade perto de 50%, abaixo do limiar 0,56. Nessa faixa, a classificação não deve orientar conduta.',
  },
];
