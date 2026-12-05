"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SolicitacaoForm from "@/components/SolicitacaoForm";
import { ApiError } from "@/lib/api";
import { editarSolicitacaoPendente } from "@/lib/solicitacoes-commands";
import { buscarSolicitacao, type SolicitacaoDetalheReadDto } from "@/lib/solicitacoes-queries";
import { useIdentidade } from "@/lib/useIdentidade";
export default function EditarSolicitacaoPage() {
 const {id}=useParams<{id:string}>();
 const router=useRouter();
 const {id:identidade, carregandoIdentidade}=useIdentidade("meu-solicitante-id");
 const solicitanteId = identidade.trim();
 const [resultado, setResultado] = useState<{
   id: string;
   solicitanteId: string;
   solicitacao?: SolicitacaoDetalheReadDto;
   erro?: string;
 }>();

 useEffect(() => {
   if (!solicitanteId) return;
   const controller = new AbortController();
   buscarSolicitacao(id, solicitanteId, controller.signal)
     .then((solicitacao) => {
       if (!controller.signal.aborted) setResultado({ id, solicitanteId, solicitacao });
     })
     .catch((e) => {
       if (!controller.signal.aborted) {
         const erro = e instanceof ApiError ? e.message : "Não foi possível carregar a solicitação.";
         setResultado({ id, solicitanteId, erro });
       }
     });
   return () => controller.abort();
 }, [id, solicitanteId]);

 const consulta = resultado?.id === id && resultado.solicitanteId === solicitanteId ? resultado : undefined;
 const { solicitacao, erro } = consulta ?? {};
 const carregando = carregandoIdentidade || Boolean(solicitanteId && !consulta);
 return <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-10"><div><Link href="/minhas-solicitacoes" className="text-sm text-zinc-500 hover:underline">← voltar</Link><h1 className="mt-3 text-2xl font-semibold">Alterar solicitação</h1><p className="mt-1 text-sm text-zinc-500">Edite os dados enquanto o pedido ainda estiver pendente.</p></div>{erro&&<p className="text-sm text-red-600">{erro}</p>}{carregando&&<p className="text-sm text-zinc-500">Carregando...</p>}{!carregando&&!solicitanteId&&<p className="text-sm text-zinc-600">Informe seu identificador em <Link className="underline" href="/minhas-solicitacoes">Minhas solicitações</Link> para editar este pedido.</p>}{solicitacao&&solicitacao.status!=="PENDENTE"&&<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Esta solicitação já foi analisada e não pode mais ser alterada.</p>}{solicitacao?.status==="PENDENTE"&&<SolicitacaoForm key={`${id}:${solicitanteId}`} inicial={solicitacao} textoBotao="Salvar alterações" aoSalvar={async dados=>{await editarSolicitacaoPendente(id,solicitanteId,dados);router.push("/minhas-solicitacoes");}}/>}</main>;
}
