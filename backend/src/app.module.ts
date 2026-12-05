import { Module } from '@nestjs/common';
import { SolicitacoesModule } from './modules/solicitacoes/solicitacoes.module.js';
@Module({ imports: [SolicitacoesModule] })
export class AppModule {}
