import { Injectable } from '@nestjs/common';
import { Prisma, type Solicitacao } from '@prisma/client';
import { SolicitacaoRepository } from '../../domain/repositories/solicitacao.repository.js';
import { SolicitacaoEmprestimo, SolicitacaoProps } from '../../domain/entities/solicitacao-emprestimo.js';
import { RegistroAuditoria } from '../../domain/entities/registro-auditoria.js';
import { ConflitoError, RegraDeNegocioError } from '../../domain/errors/domain.errors.js';
import { FinalidadeEmprestimo, SituacaoProfissional, StatusSolicitacao } from '../../domain/entities/enums.js';

import { PrismaService } from './prisma.service.js';

@Injectable()
export class PrismaSolicitacaoRepository extends SolicitacaoRepository {
  constructor(private readonly prisma: PrismaService) { super(); }

  private toDomain(row: Solicitacao): SolicitacaoEmprestimo {
    const props: SolicitacaoProps = {
      id: row.id, solicitanteId: row.solicitanteId, nomeCompleto: row.nomeCompleto,
      rendaMensal: Number(row.rendaMensal), valorSolicitado: Number(row.valorSolicitado),
      prazoMeses: row.prazoMeses, situacaoProfissional: row.situacaoProfissional as SituacaoProfissional,
      finalidade: row.finalidade as FinalidadeEmprestimo, observacoes: row.observacoes ?? undefined,
      status: row.status as StatusSolicitacao, criadaEm: row.criadaEm.toISOString(),
      atualizadaEm: row.atualizadaEm?.toISOString(),
      analise: row.analistaId && row.analisadaEm ? {
        analistaId: row.analistaId, aprovada: Boolean(row.aprovada),
        valorAprovado: row.valorAprovado == null ? undefined : Number(row.valorAprovado),
        parecer: row.parecer ?? '', analisadaEm: row.analisadaEm.toISOString(),
      } : undefined,
    };
    return new SolicitacaoEmprestimo(props);
  }
  private toData(s: SolicitacaoEmprestimo) {
    return {
      solicitanteId: s.solicitanteId, nomeCompleto: s.nomeCompleto,
      rendaMensal: new Prisma.Decimal(s.rendaMensal), valorSolicitado: new Prisma.Decimal(s.valorSolicitado),
      prazoMeses: s.prazoMeses, situacaoProfissional: s.situacaoProfissional,
      finalidade: s.finalidade, observacoes: s.observacoes ?? null, status: s.status,
      criadaEm: new Date(s.criadaEm), atualizadaEm: s.atualizadaEm ? new Date(s.atualizadaEm) : null,
      analistaId: s.analise?.analistaId ?? null, aprovada: s.analise?.aprovada ?? null,
      valorAprovado: s.analise?.valorAprovado == null ? null : new Prisma.Decimal(s.analise.valorAprovado),
      parecer: s.analise?.parecer ?? null,
      analisadaEm: s.analise?.analisadaEm ? new Date(s.analise.analisadaEm) : null,
    };
  }
  async buscarPorId(id: string) {
    const row = await this.prisma.solicitacao.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async criar(s: SolicitacaoEmprestimo): Promise<void> {
    await this.prisma.$transaction(async tx => {
      // Serializa a verificação e a criação para o mesmo solicitante.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(24105, hashtext(${s.solicitanteId}))`;
      const pendente = await tx.solicitacao.findFirst({
        where: { solicitanteId: s.solicitanteId, status: StatusSolicitacao.PENDENTE },
        select: { id: true },
      });
      if (pendente) {
        throw new ConflitoError('Você já possui uma solicitação em análise. Aguarde a conclusão antes de enviar outra.');
      }
      await tx.solicitacao.create({ data: { id: s.id, ...this.toData(s) } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  }

  async salvarEdicao(s: SolicitacaoEmprestimo, versao: string | undefined): Promise<void> {
    const resultado = await this.prisma.solicitacao.updateMany({
      where: {
        id: s.id,
        status: StatusSolicitacao.PENDENTE,
        atualizadaEm: versao ? new Date(versao) : null,
      },
      data: this.toData(s),
    });
    if (resultado.count !== 1) throw new ConflitoError('A solicitação foi modificada. Atualize a página.');
  }

  async excluir(id: string): Promise<void> {
    const resultado = await this.prisma.solicitacao.deleteMany({ where: { id, status: StatusSolicitacao.PENDENTE } });
    if (resultado.count !== 1) throw new ConflitoError('A solicitação foi modificada. Atualize a página.');
  }

  async salvarComAuditoria(s: SolicitacaoEmprestimo, registro: RegistroAuditoria, versao: string | undefined): Promise<void> {
    await this.prisma.$transaction(async tx => {
      const changed = await tx.solicitacao.updateMany({
        where: { id: s.id, status: registro.estadoAnterior, atualizadaEm: versao ? new Date(versao) : null },
        data: this.toData(s),
      });
      if (changed.count !== 1) throw new RegraDeNegocioError('Solicitação não encontrada ou já analisada. Atualize a página.');
      await tx.auditoria.create({ data: {
        idRegistro: registro.idRegistro, solicitacaoId: registro.solicitacaoId,
        estadoAnterior: registro.estadoAnterior, novoEstado: registro.novoEstado,
        autorId: registro.autorId, justificativa: registro.justificativa,
        timestamp: new Date(registro.timestamp),
      } });
    });
  }
}
