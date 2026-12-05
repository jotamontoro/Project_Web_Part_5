import type { ListarSolicitacoesResumoQuery } from './listar-solicitacoes-resumo.query.js';
import type { SolicitacaoResumoReadDto } from '../dtos/solicitacao-read.dto.js';
import type { SolicitacaoReadStore } from './solicitacao-read.store.js';

export class ListarSolicitacoesResumoHandler {
  constructor(private readonly store: SolicitacaoReadStore) {}

  async executar({ solicitanteId }: ListarSolicitacoesResumoQuery): Promise<SolicitacaoResumoReadDto[]> {
    return this.store.listarResumos(solicitanteId);
  }
}
