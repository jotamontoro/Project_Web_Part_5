import { API_URL } from "./constants";
export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
export async function requisicao<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const resposta = await fetch(`${API_URL}${caminho}`, opcoes);
  if (!resposta.ok) { const corpo = await resposta.json().catch(() => null); const mensagem = (Array.isArray(corpo?.message) ? corpo.message.join(", ") : corpo?.message) ?? "Ocorreu um erro ao falar com o servidor."; throw new ApiError(mensagem, resposta.status); }
  if (resposta.status === 204) return undefined as T;
  return resposta.json() as Promise<T>;
}
export function headersUsuario(id: string) { return { "Content-Type": "application/json", "x-user-id": id }; }
