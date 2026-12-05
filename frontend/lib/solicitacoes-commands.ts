import { headersUsuario, requisicao } from "./api";
import type { FinalidadeEmprestimo, SituacaoProfissional } from "./types";

export interface DadosSolicitacao {
  nomeCompleto: string;
  rendaMensal: number;
  valorSolicitado: number;
  prazoMeses: number;
  situacaoProfissional: SituacaoProfissional;
  finalidade: FinalidadeEmprestimo;
  observacoes?: string;
}

export interface DadosAvaliacao {
  aprovada: boolean;
  valorAprovado?: number;
  parecer: string;
}

type Confirmacao = { id: string };

export function criarSolicitacao(solicitanteId: string, dados: DadosSolicitacao) {
  return requisicao<Confirmacao>("/solicitacoes", {
    method: "POST",
    headers: headersUsuario(solicitanteId),
    body: JSON.stringify(dados),
  });
}

export function editarSolicitacaoPendente(id: string, solicitanteId: string, dados: DadosSolicitacao) {
  return requisicao<Confirmacao>(`/solicitacoes/${id}`, {
    method: "PUT",
    headers: headersUsuario(solicitanteId),
    body: JSON.stringify(dados),
  });
}

export function excluirSolicitacaoPendente(id: string, solicitanteId: string) {
  return requisicao<void>(`/solicitacoes/${id}`, {
    method: "DELETE",
    headers: headersUsuario(solicitanteId),
  });
}

export function avaliarSolicitacao(id: string, analistaId: string, dados: DadosAvaliacao) {
  return requisicao<Confirmacao>(`/analise-credito/${id}/avaliar`, {
    method: "PATCH",
    headers: { ...headersUsuario(analistaId), "x-role": "ANALISTA" },
    body: JSON.stringify(dados),
  });
}
