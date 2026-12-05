import { randomUUID } from 'node:crypto';
import { NaoEncontradoError } from '../../../domain/errors/domain.errors.js';
import type { SolicitacaoRepository } from '../../../domain/repositories/solicitacao.repository.js';
import type { AvaliarSolicitacaoCommand } from './avaliar-solicitacao.command.js';

export class AvaliarSolicitacaoHandler {
  constructor(private readonly repository: SolicitacaoRepository) {}

  async executar({ id, analistaId, dados }: AvaliarSolicitacaoCommand): Promise<string> {
    const solicitacao = await this.repository.buscarPorId(id);
    if (!solicitacao) throw new NaoEncontradoError('Solicitação não encontrada.');
    const versao = solicitacao.atualizadaEm;
    const estadoAnterior = solicitacao.status;
    solicitacao.avaliar(analistaId, dados);
    await this.repository.salvarComAuditoria(solicitacao, {
      idRegistro: randomUUID(),
      solicitacaoId: id,
      estadoAnterior,
      novoEstado: solicitacao.status,
      autorId: analistaId,
      justificativa: dados.parecer.trim(),
      timestamp: solicitacao.analise!.analisadaEm,
    }, versao);
    return id;
  }
}
