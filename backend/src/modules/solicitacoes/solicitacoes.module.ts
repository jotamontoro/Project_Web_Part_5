import { Module } from '@nestjs/common';
import { SolicitacaoRepository } from '../../domain/repositories/solicitacao.repository.js';
import { DatabaseModule } from '../../infra/database/database.module.js';
import { AvaliarSolicitacaoHandler } from './commands/avaliar-solicitacao.handler.js';
import { CriarSolicitacaoHandler } from './commands/criar-solicitacao.handler.js';
import { EditarSolicitacaoPendenteHandler } from './commands/editar-solicitacao-pendente.handler.js';
import { ExcluirSolicitacaoPendenteHandler } from './commands/excluir-solicitacao-pendente.handler.js';
import { AnaliseCreditoController } from './controllers/analise-credito.controller.js';
import { SolicitacoesController } from './controllers/solicitacoes.controller.js';
import { BuscarSolicitacaoPorIdHandler } from './queries/buscar-solicitacao-por-id.handler.js';
import { ListarAuditoriaHandler } from './queries/listar-auditoria.handler.js';
import { ListarFilaAnaliseHandler } from './queries/listar-fila-analise.handler.js';
import { ListarSolicitacoesResumoHandler } from './queries/listar-solicitacoes-resumo.handler.js';
import { SolicitacaoReadStore } from './queries/solicitacao-read.store.js';

function command<T>(handler: new (repository: SolicitacaoRepository) => T) {
  return {
    provide: handler,
    useFactory: (repository: SolicitacaoRepository) => new handler(repository),
    inject: [SolicitacaoRepository],
  };
}

function query<T>(handler: new (store: SolicitacaoReadStore) => T) {
  return {
    provide: handler,
    useFactory: (store: SolicitacaoReadStore) => new handler(store),
    inject: [SolicitacaoReadStore],
  };
}

@Module({
  imports: [DatabaseModule],
  controllers: [SolicitacoesController, AnaliseCreditoController],
  providers: [
    command(CriarSolicitacaoHandler),
    command(EditarSolicitacaoPendenteHandler),
    command(ExcluirSolicitacaoPendenteHandler),
    command(AvaliarSolicitacaoHandler),
    query(BuscarSolicitacaoPorIdHandler),
    query(ListarSolicitacoesResumoHandler),
    query(ListarFilaAnaliseHandler),
    query(ListarAuditoriaHandler),
  ],
})
export class SolicitacoesModule {}
