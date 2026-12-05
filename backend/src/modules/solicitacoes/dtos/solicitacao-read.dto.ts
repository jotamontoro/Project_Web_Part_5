import type { FinalidadeEmprestimo, SituacaoProfissional, StatusSolicitacao } from '../../../domain/entities/enums.js';

interface DadosExibicaoSolicitacao {
  id: string;
  nomeCompleto: string;
  rendaMensal: number;
  valorSolicitado: number;
  prazoMeses: number;
  situacaoProfissional: SituacaoProfissional;
  finalidade: FinalidadeEmprestimo;
  status: StatusSolicitacao;
}

export interface SolicitacaoResumoReadDto extends DadosExibicaoSolicitacao {
  criadaEm: string;
  analise?: {
    aprovada: boolean;
    valorAprovado?: number;
    parecer: string;
    analisadaEm: string;
  };
}

export interface SolicitacaoDetalheReadDto extends SolicitacaoResumoReadDto {
  observacoes?: string;
}

export interface SolicitacaoFilaReadDto extends DadosExibicaoSolicitacao {
  solicitanteId: string;
  criadaEm: string;
  observacoes?: string;
}

export interface AuditoriaReadDto {
  idRegistro: string;
  solicitacaoId: string;
  estadoAnterior: StatusSolicitacao;
  novoEstado: StatusSolicitacao;
  autorId: string;
  justificativa: string;
  timestamp: string;
}
