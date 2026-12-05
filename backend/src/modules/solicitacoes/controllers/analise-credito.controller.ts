import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import { UsuarioId } from '../../../infra/http/decorators/usuario-id.decorator.js';
import { Papeis, RolesGuard } from '../../../infra/http/guards/roles.guard.js';
import { AvaliarSolicitacaoHandler } from '../commands/avaliar-solicitacao.handler.js';
import { ListarAuditoriaHandler } from '../queries/listar-auditoria.handler.js';
import { ListarFilaAnaliseHandler } from '../queries/listar-fila-analise.handler.js';
import { DadosAvaliacaoDto } from './dados-avaliacao.dto.js';

@Controller('analise-credito')
@UseGuards(RolesGuard)
@Papeis('ANALISTA')
export class AnaliseCreditoController {
  constructor(
    private readonly listagem: ListarFilaAnaliseHandler,
    private readonly avaliacao: AvaliarSolicitacaoHandler,
    private readonly consultaAuditoria: ListarAuditoriaHandler,
  ) {}

  @Get('fila')
  fila() {
    return this.listagem.executar();
  }

  @Get(':id/auditoria')
  auditoria(@Param('id', ParseUUIDPipe) solicitacaoId: string) {
    return this.consultaAuditoria.executar({ solicitacaoId });
  }

  @Patch(':id/avaliar')
  async avaliar(
    @Param('id', ParseUUIDPipe) id: string,
    @UsuarioId() analistaId: string,
    @Body() dados: DadosAvaliacaoDto,
  ) {
    return { id: await this.avaliacao.executar({ id, analistaId, dados }) };
  }
}
