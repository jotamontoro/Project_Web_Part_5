import type { SolicitacaoFilaReadDto } from '../dtos/solicitacao-read.dto.js';
import type { SolicitacaoReadStore } from './solicitacao-read.store.js';

export class ListarFilaAnaliseHandler {
  constructor(private readonly store: SolicitacaoReadStore) {}

  async executar(): Promise<SolicitacaoFilaReadDto[]> {
    return this.store.listarFila();
  }
}
