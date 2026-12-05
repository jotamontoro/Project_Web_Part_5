import type { ListarAuditoriaQuery } from './listar-auditoria.query.js';
import type { AuditoriaReadDto } from '../dtos/solicitacao-read.dto.js';
import type { SolicitacaoReadStore } from './solicitacao-read.store.js';

export class ListarAuditoriaHandler {
  constructor(private readonly store: SolicitacaoReadStore) {}

  async executar({ solicitacaoId }: ListarAuditoriaQuery): Promise<AuditoriaReadDto[]> {
    return this.store.listarAuditoria(solicitacaoId);
  }
}
