import type { AuditoriaReadDto, SolicitacaoDetalheReadDto, SolicitacaoFilaReadDto, SolicitacaoResumoReadDto } from '../dtos/solicitacao-read.dto.js';

export abstract class SolicitacaoReadStore {
  abstract buscarDetalhe(id: string): Promise<{ solicitanteId: string; detalhe: SolicitacaoDetalheReadDto } | null>;
  abstract listarResumos(solicitanteId: string): Promise<SolicitacaoResumoReadDto[]>;
  abstract listarFila(): Promise<SolicitacaoFilaReadDto[]>;
  abstract listarAuditoria(solicitacaoId: string): Promise<AuditoriaReadDto[]>;
}
