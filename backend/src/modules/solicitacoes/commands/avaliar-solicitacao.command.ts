import type { DadosAnalise } from '../../../domain/entities/solicitacao-emprestimo.js';

export interface AvaliarSolicitacaoCommand {
  id: string;
  analistaId: string;
  dados: DadosAnalise;
}
