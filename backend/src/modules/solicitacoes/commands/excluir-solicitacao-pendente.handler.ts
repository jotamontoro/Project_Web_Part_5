import { NaoEncontradoError } from '../../../domain/errors/domain.errors.js';
import type { SolicitacaoRepository } from '../../../domain/repositories/solicitacao.repository.js';
import type { ExcluirSolicitacaoPendenteCommand } from './excluir-solicitacao-pendente.command.js';

export class ExcluirSolicitacaoPendenteHandler {
  constructor(private readonly repository: SolicitacaoRepository) {}

  async executar({ id, solicitanteId }: ExcluirSolicitacaoPendenteCommand): Promise<void> {
    const solicitacao = await this.repository.buscarPorId(id);
    if (!solicitacao) throw new NaoEncontradoError('Solicitação não encontrada.');
    solicitacao.verificarPermissao(solicitanteId);
    await this.repository.excluir(id);
  }
}
