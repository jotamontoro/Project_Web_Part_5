import type { RegistroAuditoria } from '../entities/registro-auditoria.js';
import type { SolicitacaoEmprestimo } from '../entities/solicitacao-emprestimo.js';

export abstract class SolicitacaoRepository {
  abstract buscarPorId(id: string): Promise<SolicitacaoEmprestimo | null>;
  abstract criar(solicitacao: SolicitacaoEmprestimo): Promise<void>;
  abstract salvarEdicao(solicitacao: SolicitacaoEmprestimo, versao: string | undefined): Promise<void>;
  abstract excluir(id: string): Promise<void>;
  abstract salvarComAuditoria(solicitacao: SolicitacaoEmprestimo, registro: RegistroAuditoria, versao: string | undefined): Promise<void>;
}
