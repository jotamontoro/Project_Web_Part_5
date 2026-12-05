import { describe, expect, it, vi } from 'vitest';
import { BuscarSolicitacaoPorIdHandler } from './buscar-solicitacao-por-id.handler.js';
import { NaoEncontradoError, PermissaoNegadaError } from '../../../domain/errors/domain.errors.js';
import type { SolicitacaoReadStore } from './solicitacao-read.store.js';

describe('BuscarSolicitacaoPorIdHandler - controle de acesso', () => {
  const criarCaso = (solicitacao: { solicitanteId: string; detalhe?: { id: string } } | null) => {
    const buscarDetalhe = vi.fn().mockResolvedValue(solicitacao);
    const caso = new BuscarSolicitacaoPorIdHandler({ buscarDetalhe } as unknown as SolicitacaoReadStore);
    return { caso, buscarDetalhe };
  };
  it('permite consultar a propria solicitacao', async () => {
    const solicitacao = { solicitanteId: 'usuario-1', detalhe: { id: 'pedido-1' } };
    const { caso } = criarCaso(solicitacao);
    await expect(caso.executar({ id: 'pedido-1', usuarioId: 'usuario-1' })).resolves.toBe(solicitacao.detalhe);
  });
  it('impede consultar a solicitacao de outra pessoa', async () => {
    const { caso } = criarCaso({ solicitanteId: 'usuario-2' });
    await expect(caso.executar({ id: 'pedido-1', usuarioId: 'usuario-1' })).rejects.toBeInstanceOf(PermissaoNegadaError);
  });
  it('retorna erro quando a solicitacao nao existe', async () => {
    const { caso } = criarCaso(null);
    await expect(caso.executar({ id: 'inexistente', usuarioId: 'usuario-1' })).rejects.toBeInstanceOf(NaoEncontradoError);
  });
});
