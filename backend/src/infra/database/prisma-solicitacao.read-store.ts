import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { StatusSolicitacao, type FinalidadeEmprestimo, type SituacaoProfissional } from '../../domain/entities/enums.js';
import type { AuditoriaReadDto, SolicitacaoResumoReadDto } from '../../modules/solicitacoes/dtos/solicitacao-read.dto.js';
import { SolicitacaoReadStore } from '../../modules/solicitacoes/queries/solicitacao-read.store.js';
import { PrismaService } from './prisma.service.js';

const camposExibicao = {
  id: true,
  nomeCompleto: true,
  rendaMensal: true,
  valorSolicitado: true,
  situacaoProfissional: true,
  finalidade: true,
  prazoMeses: true,
  status: true,
  criadaEm: true,
} satisfies Prisma.SolicitacaoSelect;

const camposResumo = {
  ...camposExibicao,
  aprovada: true,
  analisadaEm: true,
  valorAprovado: true,
  parecer: true,
} satisfies Prisma.SolicitacaoSelect;

type LinhaExibicao = Prisma.SolicitacaoGetPayload<{ select: typeof camposExibicao }>;
type LinhaResumo = Prisma.SolicitacaoGetPayload<{ select: typeof camposResumo }>;

function exibir(row: LinhaExibicao) {
  return {
    id: row.id,
    nomeCompleto: row.nomeCompleto,
    rendaMensal: Number(row.rendaMensal),
    valorSolicitado: Number(row.valorSolicitado),
    situacaoProfissional: row.situacaoProfissional as SituacaoProfissional,
    finalidade: row.finalidade as FinalidadeEmprestimo,
    prazoMeses: row.prazoMeses,
    status: row.status as StatusSolicitacao,
    criadaEm: row.criadaEm.toISOString(),
  };
}

function resumir(row: LinhaResumo): SolicitacaoResumoReadDto {
  return {
    ...exibir(row),
    analise: row.analisadaEm ? {
      aprovada: Boolean(row.aprovada),
      analisadaEm: row.analisadaEm.toISOString(),
      valorAprovado: row.valorAprovado == null ? undefined : Number(row.valorAprovado),
      parecer: row.parecer ?? '',
    } : undefined,
  };
}

@Injectable()
export class PrismaSolicitacaoReadStore extends SolicitacaoReadStore {
  constructor(private readonly prisma: PrismaService) { super(); }

  async buscarDetalhe(id: string) {
    const row = await this.prisma.solicitacao.findUnique({
      where: { id },
      select: { ...camposResumo, solicitanteId: true, observacoes: true },
    });
    if (!row) return null;
    return {
      solicitanteId: row.solicitanteId,
      detalhe: { ...resumir(row), observacoes: row.observacoes ?? undefined },
    };
  }

  async listarResumos(solicitanteId: string) {
    const rows = await this.prisma.solicitacao.findMany({
      where: { solicitanteId },
      orderBy: { criadaEm: 'desc' },
      select: camposResumo,
    });
    return rows.map(resumir);
  }

  async listarFila() {
    const rows = await this.prisma.solicitacao.findMany({
      where: { status: StatusSolicitacao.PENDENTE },
      orderBy: { criadaEm: 'asc' },
      select: { ...camposExibicao, solicitanteId: true, observacoes: true },
    });
    return rows.map(row => ({
      ...exibir(row),
      solicitanteId: row.solicitanteId,
      observacoes: row.observacoes ?? undefined,
    }));
  }

  async listarAuditoria(solicitacaoId: string): Promise<AuditoriaReadDto[]> {
    const rows = await this.prisma.auditoria.findMany({
      where: { solicitacaoId },
      orderBy: { timestamp: 'asc' },
      select: {
        idRegistro: true, solicitacaoId: true, estadoAnterior: true, novoEstado: true,
        autorId: true, justificativa: true, timestamp: true,
      },
    });
    return rows.map(row => ({
      idRegistro: row.idRegistro,
      solicitacaoId: row.solicitacaoId,
      estadoAnterior: row.estadoAnterior as StatusSolicitacao,
      novoEstado: row.novoEstado as StatusSolicitacao,
      autorId: row.autorId,
      justificativa: row.justificativa,
      timestamp: row.timestamp.toISOString(),
    }));
  }
}
