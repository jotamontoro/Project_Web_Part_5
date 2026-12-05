import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { UsuarioId } from '../../../infra/http/decorators/usuario-id.decorator.js';
import { CriarSolicitacaoHandler } from '../commands/criar-solicitacao.handler.js';
import { EditarSolicitacaoPendenteHandler } from '../commands/editar-solicitacao-pendente.handler.js';
import { ExcluirSolicitacaoPendenteHandler } from '../commands/excluir-solicitacao-pendente.handler.js';
import { BuscarSolicitacaoPorIdHandler } from '../queries/buscar-solicitacao-por-id.handler.js';
import { ListarSolicitacoesResumoHandler } from '../queries/listar-solicitacoes-resumo.handler.js';
import { DadosSolicitacaoDto } from './dados-solicitacao.dto.js';

@Controller('solicitacoes')
export class SolicitacoesController {
  constructor(
    private readonly criacao: CriarSolicitacaoHandler,
    private readonly listagem: ListarSolicitacoesResumoHandler,
    private readonly consulta: BuscarSolicitacaoPorIdHandler,
    private readonly edicao: EditarSolicitacaoPendenteHandler,
    private readonly exclusao: ExcluirSolicitacaoPendenteHandler,
  ) {}

  @Post()
  async criar(@UsuarioId() solicitanteId: string, @Body() dados: DadosSolicitacaoDto) {
    return { id: await this.criacao.executar({ solicitanteId, dados }) };
  }

  @Get()
  listar(@UsuarioId() solicitanteId: string) {
    return this.listagem.executar({ solicitanteId });
  }

  @Get(':id')
  buscar(@Param('id', ParseUUIDPipe) id: string, @UsuarioId() usuarioId: string) {
    return this.consulta.executar({ id, usuarioId });
  }

  @Put(':id')
  async editar(
    @Param('id', ParseUUIDPipe) id: string,
    @UsuarioId() solicitanteId: string,
    @Body() dados: DadosSolicitacaoDto,
  ) {
    return { id: await this.edicao.executar({ id, solicitanteId, dados }) };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  excluir(@Param('id', ParseUUIDPipe) id: string, @UsuarioId() solicitanteId: string) {
    return this.exclusao.executar({ id, solicitanteId });
  }
}
