import { describe, expect, it, vi } from 'vitest';
import { AvaliarSolicitacaoHandler } from './avaliar-solicitacao.handler.js';
import { SolicitacaoEmprestimo } from '../../../domain/entities/solicitacao-emprestimo.js';
import { FinalidadeEmprestimo, SituacaoProfissional, StatusSolicitacao } from '../../../domain/entities/enums.js';
import { NaoEncontradoError } from '../../../domain/errors/domain.errors.js';
import { SolicitacaoRepository } from '../../../domain/repositories/solicitacao.repository.js';

const criar = () => SolicitacaoEmprestimo.criar('pedido-1', 'cliente-1', {
  nomeCompleto: 'Maria da Silva', rendaMensal: 4000, valorSolicitado: 5000,
  prazoMeses: 12, situacaoProfissional: SituacaoProfissional.CLT,
  finalidade: FinalidadeEmprestimo.PESSOAL,
});

describe('AvaliarSolicitacaoHandler - auditoria', () => {
  it('registra transicao e justificativa junto da avaliacao', async () => {
    const solicitacao = criar();
    const salvarComAuditoria = vi.fn().mockResolvedValue(undefined);
    const repo = { buscarPorId: vi.fn().mockResolvedValue(solicitacao), salvarComAuditoria } as unknown as SolicitacaoRepository;
    const resultado = await new AvaliarSolicitacaoHandler(repo).executar({ id: 'pedido-1', analistaId: 'analista-1', dados: {
      aprovada: true, valorAprovado: 4500, parecer: '  Perfil aprovado  ',
    } });
    expect(resultado).toBe('pedido-1');
    expect(solicitacao.status).toBe(StatusSolicitacao.APROVADA);
    expect(salvarComAuditoria).toHaveBeenCalledOnce();
    expect(salvarComAuditoria).toHaveBeenCalledWith(solicitacao, expect.objectContaining({
      solicitacaoId: 'pedido-1', estadoAnterior: StatusSolicitacao.PENDENTE,
      novoEstado: StatusSolicitacao.APROVADA, autorId: 'analista-1', justificativa: 'Perfil aprovado',
      idRegistro: expect.any(String), timestamp: expect.any(String),
    }), undefined);
  });

  it('nao gera auditoria quando a avaliacao e invalida', async () => {
    const salvarComAuditoria = vi.fn();
    const repo = { buscarPorId: vi.fn().mockResolvedValue(criar()), salvarComAuditoria } as unknown as SolicitacaoRepository;
    await expect(new AvaliarSolicitacaoHandler(repo).executar({ id: 'pedido-1', analistaId: 'cliente-1', dados: {
      aprovada: false, parecer: 'Negado',
    } })).rejects.toThrow();
    expect(salvarComAuditoria).not.toHaveBeenCalled();
  });

  it('retorna erro quando a solicitacao nao existe', async () => {
    const repo = { buscarPorId: vi.fn().mockResolvedValue(null) } as unknown as SolicitacaoRepository;
    await expect(new AvaliarSolicitacaoHandler(repo).executar({ id: 'inexistente', analistaId: 'analista-1', dados: {
      aprovada: false, parecer: 'Negado',
    } })).rejects.toThrow(NaoEncontradoError);
  });
});
