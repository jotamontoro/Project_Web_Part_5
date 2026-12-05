import { StatusSolicitacao } from '../../domain/entities/enums.js';
import type { SolicitacaoProps } from '../../domain/entities/solicitacao-emprestimo.js';
import type { AuditoriaReadDto, SolicitacaoResumoReadDto } from '../../modules/solicitacoes/dtos/solicitacao-read.dto.js';
import { SolicitacaoReadStore } from '../../modules/solicitacoes/queries/solicitacao-read.store.js';
import type { JsonDatabaseService } from './json-database.service.js';

function exibir({ id, nomeCompleto, rendaMensal, valorSolicitado, prazoMeses, situacaoProfissional, finalidade, status, criadaEm }: SolicitacaoProps) {
  return { id, nomeCompleto, rendaMensal, valorSolicitado, prazoMeses, situacaoProfissional, finalidade, status, criadaEm };
}

function resumir(solicitacao: SolicitacaoProps): SolicitacaoResumoReadDto {
  const analise = solicitacao.analise;
  return {
    ...exibir(solicitacao),
    analise: analise && {
      aprovada: analise.aprovada,
      valorAprovado: analise.valorAprovado,
      parecer: analise.parecer,
      analisadaEm: analise.analisadaEm,
    },
  };
}

export class JsonSolicitacaoReadStore extends SolicitacaoReadStore {
  constructor(private readonly banco: JsonDatabaseService) { super(); }

  async buscarDetalhe(id: string) {
    const registro = (await this.banco.ler<SolicitacaoProps>('solicitacoes')).find(item => item.id === id);
    if (!registro) return null;
    return {
      solicitanteId: registro.solicitanteId,
      detalhe: { ...resumir(registro), observacoes: registro.observacoes },
    };
  }

  async listarResumos(solicitanteId: string) {
    return (await this.banco.ler<SolicitacaoProps>('solicitacoes'))
      .filter(item => item.solicitanteId === solicitanteId)
      .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))
      .map(resumir);
  }

  async listarFila() {
    return (await this.banco.ler<SolicitacaoProps>('solicitacoes'))
      .filter(item => item.status === StatusSolicitacao.PENDENTE)
      .sort((a, b) => a.criadaEm.localeCompare(b.criadaEm))
      .map(item => ({ ...exibir(item), solicitanteId: item.solicitanteId, observacoes: item.observacoes }));
  }

  async listarAuditoria(solicitacaoId: string): Promise<AuditoriaReadDto[]> {
    return (await this.banco.ler<AuditoriaReadDto>('auditoria'))
      .filter(item => item.solicitacaoId === solicitacaoId)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }
}
