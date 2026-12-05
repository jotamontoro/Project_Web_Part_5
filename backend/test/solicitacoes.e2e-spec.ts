import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { AppModule } from '../dist/app.module.js';
import { SolicitacaoRepository } from '../dist/domain/repositories/solicitacao.repository.js';
import { JsonDatabaseService } from '../dist/infra/database/json-database.service.js';
import { JsonSolicitacaoRepository } from '../dist/infra/database/json-solicitacao.repository.js';
import { JsonSolicitacaoReadStore } from '../dist/infra/database/json-solicitacao.read-store.js';
import { SolicitacaoReadStore } from '../dist/modules/solicitacoes/queries/solicitacao-read.store.js';
import { configurarApp } from '../dist/infra/http/configurar-app.js';

let app: INestApplication | undefined;
let diretorio: string | undefined;

beforeAll(async () => {
  diretorio = await mkdtemp(join(tmpdir(), 'credfacil-e2e-'));
  vi.stubEnv('DB_ARQUIVO', join(diretorio, 'solicitacoes.json'));
  const banco = new JsonDatabaseService();
  vi.unstubAllEnvs();
  await banco.onModuleInit();

  const modulo = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(SolicitacaoRepository)
    .useValue(new JsonSolicitacaoRepository(banco))
    .overrideProvider(SolicitacaoReadStore)
    .useValue(new JsonSolicitacaoReadStore(banco))
    .compile();
  app = modulo.createNestApplication();
  configurarApp(app);
  await app.init();
});

afterAll(async () => {
  await app?.close();
  if (diretorio) await rm(diretorio, { recursive: true, force: true });
});

it('registra uma solicitação, aplica a regra de pendência e persiste a decisão com auditoria', async () => {
  const api = request(app!.getHttpServer());
  const solicitante = { 'x-user-id': 'solicitante-teste' };
  const analista = { 'x-user-id': 'analista-teste', 'x-role': 'ANALISTA' };
  const dados = {
    nomeCompleto: 'Pessoa de Teste',
    rendaMensal: 3000,
    valorSolicitado: 1200,
    prazoMeses: 12,
    situacaoProfissional: 'CLT',
    finalidade: 'PESSOAL',
    observacoes: 'Reforma planejada',
  };

  const [primeira, segunda] = await Promise.all([
    api.post('/solicitacoes').set(solicitante).send(dados),
    api.post('/solicitacoes').set(solicitante).send(dados),
  ]);
  expect([primeira.status, segunda.status].sort()).toEqual([201, 409]);
  const criada = primeira.status === 201 ? primeira : segunda;
  const id = criada.body.id as string;
  expect(criada.body).toEqual({ id: expect.any(String) });

  const edicao = await api.put(`/solicitacoes/${id}`).set(solicitante)
    .send({ ...dados, valorSolicitado: 1300 }).expect(200);
  expect(edicao.body).toEqual({ id });
  const resumo = await api.get('/solicitacoes').set(solicitante).expect(200);
  expect(resumo.body).toEqual([expect.objectContaining({ id, valorSolicitado: 1300 })]);
  expect(resumo.body[0]).not.toHaveProperty('observacoes');
  expect(resumo.body[0]).not.toHaveProperty('solicitanteId');
  await api.get(`/solicitacoes/${id}`).set('x-user-id', 'outro').expect(403);

  const fila = await api.get('/analise-credito/fila').set(analista).expect(200);
  expect(fila.body).toEqual([expect.objectContaining({ id, status: 'PENDENTE', observacoes: dados.observacoes })]);
  expect(fila.body[0]).not.toHaveProperty('analise');

  const avaliacao = await api.patch(`/analise-credito/${id}/avaliar`).set(analista)
    .send({ aprovada: true, valorAprovado: 1000, parecer: 'Parecer de teste' })
    .expect(200);
  expect(avaliacao.body).toEqual({ id });

  const resultado = await api.get(`/solicitacoes/${id}`).set(solicitante).expect(200);
  expect(resultado.body).toMatchObject({
    status: 'APROVADA',
    observacoes: dados.observacoes,
    analise: { aprovada: true, valorAprovado: 1000, parecer: 'Parecer de teste' },
  });
  expect(resultado.body.analise).not.toHaveProperty('analistaId');
  const filaAtualizada = await api.get('/analise-credito/fila').set(analista).expect(200);
  expect(filaAtualizada.body).toEqual([]);
  const auditoria = await api.get(`/analise-credito/${id}/auditoria`).set(analista).expect(200);
  expect(auditoria.body).toEqual([expect.objectContaining({ solicitacaoId: id, novoEstado: 'APROVADA' })]);

  const nova = await api.post('/solicitacoes').set(solicitante).send(dados).expect(201);
  await api.delete(`/solicitacoes/${nova.body.id}`).set(solicitante).expect(204, '');
  await api.get(`/solicitacoes/${nova.body.id}`).set(solicitante).expect(404);
});
