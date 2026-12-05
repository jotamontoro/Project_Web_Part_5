import { randomUUID } from 'node:crypto';
import { SolicitacaoEmprestimo } from '../../../domain/entities/solicitacao-emprestimo.js';
import type { SolicitacaoRepository } from '../../../domain/repositories/solicitacao.repository.js';
import type { CriarSolicitacaoCommand } from './criar-solicitacao.command.js';

export class CriarSolicitacaoHandler {
  constructor(private readonly repository: SolicitacaoRepository) {}

  async executar({ solicitanteId, dados }: CriarSolicitacaoCommand): Promise<string> {
    const solicitacao = SolicitacaoEmprestimo.criar(randomUUID(), solicitanteId, dados);
    await this.repository.criar(solicitacao);
    return solicitacao.id;
  }
}
