'use server'

import { revalidatePath } from "next/cache"
import { getUsuarioLogado } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

type ActionResult = { success: boolean; message: string }
type ModoEditor = "publicacoes" | "noticias" | "trabalhos"

function pertenceAoModo(tipo: string, modo: ModoEditor) {
  if (modo === "noticias") return tipo === "Materia"
  if (modo === "trabalhos") return tipo !== "Materia"
  return TIPOS.includes(tipo)
}

const TIPOS = ["Artigo", "Tcc", "Tese", "Dissertacao", "Outro", "Materia", "Livro"]
const STATUS = ["RASCUNHO", "PUBLICADO"]

function criarSlug(texto: string) {
  const base = texto.normalize("NFD").replace(/[^a-zA-Z0-9\s-]/g, "")
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
  return `${base || "publicacao"}-${Date.now()}`
}

function lerDados(formData: FormData, modo: ModoEditor = "publicacoes") {
  const titulo = String(formData.get("titulo") ?? "").trim()
  const tipo_publicacao = String(formData.get("tipo_publicacao") ?? "")
  const autoresBrutos = String(formData.get("autores") ?? "").trim()
  let autoresLista: string[]
  try {
    const valor = JSON.parse(autoresBrutos)
    autoresLista = Array.isArray(valor) ? valor.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean) : [autoresBrutos].filter(Boolean)
  } catch {
    autoresLista = autoresBrutos.split(",").map((item) => item.trim()).filter(Boolean)
  }
  const autores = autoresLista.join(", ")
  const resumo = String(formData.get("resumo") ?? "").trim()
  const anoValor = String(formData.get("ano") ?? "").trim()
  const status = String(formData.get("status") ?? "RASCUNHO")
  const url_documento = String(formData.get("url_documento") ?? "").trim()
  const keywordsBrutas = String(formData.get("keywords") ?? "")
  let keywords: string[]
  try {
    const valor = JSON.parse(keywordsBrutas)
    keywords = Array.isArray(valor) ? valor.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean) : [keywordsBrutas].filter(Boolean)
  } catch {
    keywords = keywordsBrutas.split(",").map((item) => item.trim()).filter(Boolean)
  }
  let membros: number[] = []

  try {
    const valor = JSON.parse(String(formData.get("membros") ?? "[]"))
    if (!Array.isArray(valor) || valor.some((id) => !Number.isInteger(id) || id <= 0)) {
      throw new Error()
    }
    membros = [...new Set(valor)] as number[]
  } catch {
    throw new Error("A seleção de membros vinculados é inválida.")
  }

  const ano = anoValor ? Number(anoValor) : null
  if (!titulo) throw new Error("Informe o título da publicação.")
  if (!TIPOS.includes(tipo_publicacao) || !pertenceAoModo(tipo_publicacao, modo)) throw new Error("Selecione um tipo de conteúdo válido para esta seção.")
  if (!STATUS.includes(status)) throw new Error("Status inválido.")
  if (ano !== null && (!Number.isInteger(ano) || ano < 1900 || ano > new Date().getFullYear() + 1)) {
    throw new Error("Informe um ano válido.")
  }

  if (url_documento && !url_documento.startsWith("/documentos/")) {
    try {
      const url = new URL(url_documento)
      if (!["http:", "https:"].includes(url.protocol)) throw new Error()
    } catch {
      throw new Error("O documento deve ser uma URL HTTP/HTTPS válida ou um arquivo enviado.")
    }
  }

  return {
    titulo, tipo_publicacao, autores: autores || null, membros, keywords,
    url_documento: url_documento || null, resumo: resumo || null, ano, status,
  }
}

async function validarMembros(membros: number[]) {
  if (!membros.length) return
  const quantidadeValida = await prisma.usuarios.count({
    where: { id: { in: membros }, ativo: true },
  })
  if (quantidadeValida !== membros.length) {
    throw new Error("Um ou mais membros selecionados não estão ativos ou não existem.")
  }
}

function atualizarPaginas(modo: ModoEditor) {
  revalidatePath("/")
  revalidatePath("/editar/publis")
  if (modo === "noticias") revalidatePath("/editar/noticias")
  if (modo === "trabalhos") revalidatePath("/editar/trabalhos")
}

export async function criarPublicacao(formData: FormData, modo: ModoEditor = "publicacoes"): Promise<ActionResult> {
  const usuario = await getUsuarioLogado()
  if (!usuario) return { success: false, message: "Sua sessão expirou. Entre novamente." }

  try {
    const dados = lerDados(formData, modo)
    await validarMembros(dados.membros)
    await prisma.publicacao.create({
      data: { ...dados, membros: dados.membros, slug: criarSlug(dados.titulo), usuario_responsavel_id: usuario.id },
    })
    atualizarPaginas(modo)
    return { success: true, message: "Publicação criada com sucesso." }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Não foi possível criar a publicação." }
  }
}

export async function editarPublicacao(id: number, formData: FormData, modo: ModoEditor = "publicacoes"): Promise<ActionResult> {
  const usuario = await getUsuarioLogado()
  if (!usuario) return { success: false, message: "Sua sessão expirou. Entre novamente." }
  if (!Number.isInteger(id) || id <= 0) return { success: false, message: "Publicação inválida." }

  try {
    const dados = lerDados(formData, modo)
    await validarMembros(dados.membros)
    const atual = await prisma.publicacao.findUnique({ where: { id }, select: { id: true, tipo_publicacao: true } })
    if (!atual || !pertenceAoModo(atual.tipo_publicacao, modo)) return { success: false, message: "Conteúdo não encontrado nesta seção." }
    await prisma.publicacao.update({ where: { id }, data: { ...dados, membros: dados.membros } })
    atualizarPaginas(modo)
    return { success: true, message: "Publicação atualizada com sucesso." }
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Não foi possível atualizar a publicação." }
  }
}

export async function excluirPublicacao(id: number, modo: ModoEditor = "publicacoes"): Promise<ActionResult> {
  const usuario = await getUsuarioLogado()
  if (!usuario) return { success: false, message: "Sua sessão expirou. Entre novamente." }
  if (!Number.isInteger(id) || id <= 0) return { success: false, message: "Publicação inválida." }

  try {
    const atual = await prisma.publicacao.findUnique({ where: { id }, select: { tipo_publicacao: true } })
    if (!atual || !pertenceAoModo(atual.tipo_publicacao, modo)) return { success: false, message: "Conteúdo não encontrado nesta seção." }
    await prisma.publicacao.delete({ where: { id } })
    atualizarPaginas(modo)
    return { success: true, message: "Publicação excluída com sucesso." }
  } catch {
    return { success: false, message: "Não foi possível excluir a publicação." }
  }
}
