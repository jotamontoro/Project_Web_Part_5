import type { DadosSolicitacao } from '../../../domain/entities/solicitacao-emprestimo.js';

export interface EditarSolicitacaoPendenteCommand {
  id: string;
  solicitanteId: string;
  dados: DadosSolicitacao;
}
