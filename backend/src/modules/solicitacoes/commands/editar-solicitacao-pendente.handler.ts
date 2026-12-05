import { NaoEncontradoError } from '../../../domain/errors/domain.errors.js';
import type { SolicitacaoRepository } from '../../../domain/repositories/solicitacao.repository.js';
import type { EditarSolicitacaoPendenteCommand } from './editar-solicitacao-pendente.command.js';

export class EditarSolicitacaoPendenteHandler {
  constructor(private readonly repository: SolicitacaoRepository) {}

  async executar({ id, solicitanteId, dados }: EditarSolicitacaoPendenteCommand): Promise<string> {
    const solicitacao = await this.repository.buscarPorId(id);
    if (!solicitacao) throw new NaoEncontradoError('Solicitação não encontrada.');
    const versao = solicitacao.atualizadaEm;
    solicitacao.editar(solicitanteId, dados);
    await this.repository.salvarEdicao(solicitacao, versao);
    return id;
  }
}
