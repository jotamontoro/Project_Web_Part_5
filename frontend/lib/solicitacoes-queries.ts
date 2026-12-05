import { headersUsuario, requisicao } from "./api";
import type { FinalidadeEmprestimo, SituacaoProfissional, StatusSolicitacao } from "./types";

interface DadosExibicaoSolicitacao {
  id: string;
  nomeCompleto: string;
  rendaMensal: number;
  valorSolicitado: number;
  prazoMeses: number;
  situacaoProfissional: SituacaoProfissional;
  finalidade: FinalidadeEmprestimo;
  status: StatusSolicitacao;
  criadaEm: string;
}

export interface SolicitacaoResumoReadDto extends DadosExibicaoSolicitacao {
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
  observacoes?: string;
}

export function listarMinhasSolicitacoes(solicitanteId: string, signal?: AbortSignal) {
  return requisicao<SolicitacaoResumoReadDto[]>("/solicitacoes", {
    headers: headersUsuario(solicitanteId),
    signal,
  });
}

export function buscarSolicitacao(id: string, usuarioId: string, signal?: AbortSignal) {
  return requisicao<SolicitacaoDetalheReadDto>(`/solicitacoes/${id}`, {
    headers: headersUsuario(usuarioId),
    signal,
  });
}

export function buscarFila(signal?: AbortSignal) {
  return requisicao<SolicitacaoFilaReadDto[]>("/analise-credito/fila", {
    headers: { "x-role": "ANALISTA" },
    signal,
  });
}
