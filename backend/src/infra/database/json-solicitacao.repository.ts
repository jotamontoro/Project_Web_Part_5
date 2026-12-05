import { StatusSolicitacao } from '../../domain/entities/enums.js';
import type { RegistroAuditoria } from '../../domain/entities/registro-auditoria.js';
import { SolicitacaoEmprestimo, type SolicitacaoProps } from '../../domain/entities/solicitacao-emprestimo.js';
import { ConflitoError, RegraDeNegocioError } from '../../domain/errors/domain.errors.js';
import { SolicitacaoRepository } from '../../domain/repositories/solicitacao.repository.js';
import type { JsonDatabaseService } from './json-database.service.js';

const COLECAO = 'solicitacoes';

export class JsonSolicitacaoRepository extends SolicitacaoRepository {
  constructor(private readonly banco: JsonDatabaseService) { super(); }

  async buscarPorId(id: string): Promise<SolicitacaoEmprestimo | null> {
    const registro = (await this.banco.ler<SolicitacaoProps>(COLECAO)).find(item => item.id === id);
    return registro ? new SolicitacaoEmprestimo(registro) : null;
  }

  criar(solicitacao: SolicitacaoEmprestimo): Promise<void> {
    return this.banco.alterar<SolicitacaoProps>(COLECAO, itens => {
      if (itens.some(item => item.solicitanteId === solicitacao.solicitanteId && item.status === StatusSolicitacao.PENDENTE)) {
        throw new ConflitoError('Você já possui uma solicitação em análise. Aguarde a conclusão antes de enviar outra.');
      }
      return [...itens, { ...solicitacao }];
    });
  }

  salvarEdicao(solicitacao: SolicitacaoEmprestimo, versao: string | undefined): Promise<void> {
    return this.banco.alterar<SolicitacaoProps>(COLECAO, itens => {
      const indice = itens.findIndex(item =>
        item.id === solicitacao.id && item.status === StatusSolicitacao.PENDENTE && item.atualizadaEm === versao);
      if (indice < 0) throw new ConflitoError('A solicitação foi modificada. Atualize a página.');
      itens[indice] = { ...solicitacao };
      return itens;
    });
  }

  excluir(id: string): Promise<void> {
    return this.banco.alterar<SolicitacaoProps>(COLECAO, itens => {
      const indice = itens.findIndex(item => item.id === id && item.status === StatusSolicitacao.PENDENTE);
      if (indice < 0) throw new ConflitoError('A solicitação foi modificada. Atualize a página.');
      return itens.filter((_, posicao) => posicao !== indice);
    });
  }

  salvarComAuditoria(solicitacao: SolicitacaoEmprestimo, registro: RegistroAuditoria, versao: string | undefined): Promise<void> {
    return this.banco.alterarBanco(banco => {
      const itens = (banco[COLECAO] ?? []) as SolicitacaoProps[];
      const indice = itens.findIndex(item =>
        item.id === solicitacao.id && item.status === registro.estadoAnterior && item.atualizadaEm === versao);
      if (indice < 0) throw new RegraDeNegocioError('A solicitação foi modificada por outro usuário. Atualize a página.');
      itens[indice] = { ...solicitacao };
      banco[COLECAO] = itens;
      banco.auditoria = [...(banco.auditoria ?? []), registro];
    });
  }
}
