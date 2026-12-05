"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { excluirSolicitacaoPendente } from "@/lib/solicitacoes-commands";
import { listarMinhasSolicitacoes, type SolicitacaoResumoReadDto } from "@/lib/solicitacoes-queries";
import { formatarData, formatarMoeda, rotuloFinalidade, rotuloSituacaoProfissional } from "@/lib/constants";
import { useIdentidade } from "@/lib/useIdentidade";
type Consulta = {
  solicitanteId: string;
  atualizacao: number;
  solicitacoes: SolicitacaoResumoReadDto[];
  erro: string;
};

export default function MinhasSolicitacoesPage() {
 const {id,atualizar}=useIdentidade("meu-solicitante-id");
 const solicitanteId = id.trim();
 const [consulta, setConsulta] = useState<Consulta>();
 const [atualizacao, setAtualizacao] = useState(0);

 function buscar() {
   setAtualizacao(anterior => anterior + 1);
 }

 useEffect(() => {
   if (!solicitanteId) return;
   const controller = new AbortController();
   listarMinhasSolicitacoes(solicitanteId, controller.signal)
     .then((solicitacoes) => {
       if (!controller.signal.aborted) setConsulta({ solicitanteId, atualizacao, solicitacoes, erro: "" });
     })
     .catch((e) => {
       if (!controller.signal.aborted) {
         const erro = e instanceof ApiError ? e.message : "Não foi possível carregar as solicitações.";
         setConsulta({ solicitanteId, atualizacao, solicitacoes: [], erro });
       }
     });
   return () => controller.abort();
 }, [solicitanteId, atualizacao]);

 const resultado = consulta?.solicitanteId === solicitanteId ? consulta : undefined;
 const carregando = Boolean(solicitanteId) && resultado?.atualizacao !== atualizacao;
 const solicitacoes = resultado?.solicitacoes ?? [];
 const erro = carregando ? "" : resultado?.erro ?? "";

 async function excluir(id: string) {
   if (!window.confirm("Deseja realmente excluir esta solicitação?")) return;
   try {
     await excluirSolicitacaoPendente(id, solicitanteId);
     buscar();
   } catch (e) {
     const mensagem = e instanceof ApiError ? e.message : "Não foi possível excluir a solicitação.";
     setConsulta((atual) => atual?.solicitanteId === solicitanteId ? { ...atual, erro: mensagem } : atual);
   }
 }
 const status=(s:string)=>s==="PENDENTE"?"Em análise":s==="APROVADA"?"Aprovada":"Reprovada"; const cor=(s:string)=>s==="PENDENTE"?"bg-amber-100 text-amber-800":s==="APROVADA"?"bg-green-100 text-green-800":"bg-red-100 text-red-800";
 return <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10"><div><Link href="/" className="text-sm text-zinc-500 hover:underline">← voltar</Link><h1 className="mt-3 text-2xl font-semibold">Minhas solicitações</h1><p className="mt-1 text-sm text-zinc-500">Consulte, altere ou exclua seus pedidos ainda não analisados.</p></div><label className="flex flex-col gap-1 text-sm">Seu identificador de solicitante<input className="rounded-lg border border-zinc-300 px-3 py-2" value={id} onChange={e=>atualizar(e.target.value)} placeholder="Ex.: cliente01"/></label><div className="flex flex-wrap gap-3"><button onClick={buscar} disabled={carregando||!solicitanteId.trim()} className="rounded-lg bg-black px-4 py-2 text-sm text-white disabled:opacity-50">{carregando?"Buscando...":"Consultar solicitações"}</button><Link href="/solicitar" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm">Nova solicitação</Link></div>{erro&&<p className="text-sm text-red-600">{erro}</p>}{!carregando&&solicitacoes.length===0&&!erro&&<p className="text-sm text-zinc-500">Nenhuma solicitação encontrada para esse identificador.</p>}
 <ul className="flex flex-col gap-4">{solicitacoes.map(s=><li key={s.id} className="rounded-xl border border-zinc-200 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{formatarMoeda(s.valorSolicitado)} · {s.prazoMeses} meses</span><span className={`rounded-full px-3 py-1 text-xs font-medium ${cor(s.status)}`}>{status(s.status)}</span></div><p className="mt-2 text-sm text-zinc-500">Solicitado em {formatarData(s.criadaEm)} · {rotuloFinalidade(s.finalidade)}</p><div className="mt-3 grid gap-1 text-sm sm:grid-cols-2"><p><strong>Solicitante:</strong> {s.nomeCompleto}</p><p><strong>Renda mensal:</strong> {formatarMoeda(s.rendaMensal)}</p><p><strong>Situação profissional:</strong> {rotuloSituacaoProfissional(s.situacaoProfissional)}</p></div>{s.analise&&<div className="mt-4 rounded-lg bg-zinc-50 p-4 text-sm"><p><strong>Resultado:</strong> {s.analise.aprovada?"Crédito aprovado":"Crédito não aprovado"}</p>{s.analise.valorAprovado!==undefined&&<p><strong>Valor aprovado:</strong> {formatarMoeda(s.analise.valorAprovado)}</p>}<p className="mt-1"><strong>Parecer:</strong> {s.analise.parecer}</p><p className="mt-2 text-xs text-zinc-400">Analisado em {formatarData(s.analise.analisadaEm)}</p></div>}{s.status==="PENDENTE"&&<div className="mt-4 flex gap-2 border-t border-zinc-100 pt-4"><Link href={`/solicitacoes/${s.id}/editar`} className="rounded-lg bg-blue-700 px-3 py-2 text-sm text-white hover:bg-blue-800">Alterar</Link><button onClick={()=>excluir(s.id)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50">Excluir</button></div>}</li>)}</ul></main>;
}
