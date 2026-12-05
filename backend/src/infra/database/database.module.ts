import { Module } from '@nestjs/common';
import { SolicitacaoRepository } from '../../domain/repositories/solicitacao.repository.js';
import { SolicitacaoReadStore } from '../../modules/solicitacoes/queries/solicitacao-read.store.js';
import { PrismaSolicitacaoRepository } from './prisma-solicitacao.repository.js';
import { PrismaSolicitacaoReadStore } from './prisma-solicitacao.read-store.js';
import { PrismaService } from './prisma.service.js';

@Module({
  providers: [
    PrismaService,
    { provide: SolicitacaoRepository, useClass: PrismaSolicitacaoRepository },
    { provide: SolicitacaoReadStore, useClass: PrismaSolicitacaoReadStore },
  ],
  exports: [SolicitacaoRepository, SolicitacaoReadStore],
})
export class DatabaseModule {}
