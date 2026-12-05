import { NaoEncontradoError, PermissaoNegadaError } from '../../../domain/errors/domain.errors.js';
import type { BuscarSolicitacaoPorIdQuery } from './buscar-solicitacao-por-id.query.js';
import type { SolicitacaoDetalheReadDto } from '../dtos/solicitacao-read.dto.js';
import type { SolicitacaoReadStore } from './solicitacao-read.store.js';

export class BuscarSolicitacaoPorIdHandler {
  constructor(private readonly store: SolicitacaoReadStore) {}

  async executar({ id, usuarioId }: BuscarSolicitacaoPorIdQuery): Promise<SolicitacaoDetalheReadDto> {
    const resultado = await this.store.buscarDetalhe(id);
    if (!resultado) throw new NaoEncontradoError('Solicitação não encontrada.');
    if (resultado.solicitanteId !== usuarioId) {
      throw new PermissaoNegadaError('Você não pode consultar a solicitação de outro usuário.');
    }
    return resultado.detalhe;
  }
}
