import type { DadosSolicitacao } from '../../../domain/entities/solicitacao-emprestimo.js';

export interface CriarSolicitacaoCommand {
  solicitanteId: string;
  dados: DadosSolicitacao;
}
