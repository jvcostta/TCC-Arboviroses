// As 21 chaves da ficha, na ordem do esquema da API (api/schemas.py),
// com os rótulos legíveis do modelo (resumo §4).
import type { ChaveClinica } from './glossario';

export const sinaisClinicos: { chave: ChaveClinica; rotulo: string }[] = [
  { chave: 'FEBRE', rotulo: 'Febre' },
  { chave: 'MIALGIA', rotulo: 'Mialgia' },
  { chave: 'CEFALEIA', rotulo: 'Cefaleia' },
  { chave: 'EXANTEMA', rotulo: 'Exantema' },
  { chave: 'VOMITO', rotulo: 'Vômito' },
  { chave: 'NAUSEA', rotulo: 'Náusea' },
  { chave: 'DOR_COSTAS', rotulo: 'Dor nas costas' },
  { chave: 'DOR_RETRO', rotulo: 'Dor retro-orbital' },
  { chave: 'CONJUNTVIT', rotulo: 'Conjuntivite' },
  { chave: 'ARTRITE', rotulo: 'Artrite' },
  { chave: 'ARTRALGIA', rotulo: 'Artralgia' },
  { chave: 'PETEQUIA_N', rotulo: 'Petéquias' },
  { chave: 'LEUCOPENIA', rotulo: 'Leucopenia' },
  { chave: 'LACO', rotulo: 'Prova do laço positiva' },
];

export const comorbidades: { chave: ChaveClinica; rotulo: string }[] = [
  { chave: 'DIABETES', rotulo: 'Diabetes' },
  { chave: 'HIPERTENSA', rotulo: 'Hipertensão arterial' },
  { chave: 'RENAL', rotulo: 'Doença renal crônica' },
  { chave: 'AUTO_IMUNE', rotulo: 'Doença autoimune' },
  { chave: 'HEMATOLOG', rotulo: 'Doença hematológica' },
  { chave: 'HEPATOPAT', rotulo: 'Hepatopatia' },
  { chave: 'ACIDO_PEPT', rotulo: 'Doença ácido-péptica' },
];

export const todasAsChaves = [...sinaisClinicos, ...comorbidades].map((s) => s.chave);

export const opcoesSexo = [
  { valor: 'F', rotulo: 'Feminino' },
  { valor: 'M', rotulo: 'Masculino' },
  { valor: 'I', rotulo: 'Ignorado' },
] as const;

/** Códigos do SINAN para CS_GESTANT (resumo §4). */
export const opcoesGestacao = [
  { valor: 5, rotulo: 'Não' },
  { valor: 6, rotulo: 'Não se aplica' },
  { valor: 1, rotulo: '1º trimestre' },
  { valor: 2, rotulo: '2º trimestre' },
  { valor: 3, rotulo: '3º trimestre' },
  { valor: 4, rotulo: 'Idade gestacional ignorada' },
  { valor: 9, rotulo: 'Ignorado' },
] as const;

export const meses = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/** Caso do botão "Usar um exemplo" (só preenche a ficha; o resultado vem da API). */
export const exemplo = {
  sinais: ['ARTRALGIA', 'ARTRITE', 'FEBRE', 'CEFALEIA', 'EXANTEMA'] as ChaveClinica[],
  idade: 42,
  sexo: 'F',
  gestacao: 5,
  mes: 8,
};
