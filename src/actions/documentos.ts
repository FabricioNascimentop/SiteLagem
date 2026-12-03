'use server'

import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { getUsuarioLogado } from "@/lib/auth"

type UploadResult = { success: boolean; message: string; url?: string }

export async function uploadDocumentoPublicacao(formData: FormData): Promise<UploadResult> {
  const usuario = await getUsuarioLogado()
  if (!usuario) return { success: false, message: "Sua sessão expirou. Entre novamente." }

  const arquivo = formData.get("arquivo")
  if (!(arquivo instanceof File)) return { success: false, message: "Selecione um arquivo PDF." }
  if (arquivo.type !== "application/pdf" || !arquivo.name.toLowerCase().endsWith(".pdf")) {
    return { success: false, message: "Formato inválido. Envie um arquivo PDF." }
  }
  const assinatura = new TextDecoder().decode(await arquivo.slice(0, 5).arrayBuffer())
  if (assinatura !== "%PDF-") {
    return { success: false, message: "O arquivo selecionado não possui uma assinatura PDF válida." }
  }
  if (arquivo.size <= 0 || arquivo.size > 20 * 1024 * 1024) {
    return { success: false, message: "O PDF deve ter no máximo 20 MB." }
  }

  try {
    const diretorio = path.join(process.cwd(), "public", "documentos")
    await mkdir(diretorio, { recursive: true })
    const nomeArquivo = `${randomUUID()}.pdf`
    await writeFile(path.join(diretorio, nomeArquivo), Buffer.from(await arquivo.arrayBuffer()))
    return { success: true, message: "PDF enviado. Salve a publicação para registrar o documento.", url: `/documentos/${nomeArquivo}` }
  } catch {
    return { success: false, message: "Não foi possível armazenar o PDF." }
  }
}


export async function validarDocumento(formData: FormData): Promise<{ success: boolean; message: string }> {
  const usuario = await getUsuarioLogado()
  if (!usuario) return { success: false, message: "Sua sessão expirou. Entre novamente." }

  const arquivo = formData.get("arquivo")
  if (!(arquivo instanceof File)) return { success: false, message: "Selecione um arquivo PDF." }
  if (!arquivo.name.toLowerCase().endsWith(".pdf") || arquivo.type !== "application/pdf") {
    return { success: false, message: "Formato inválido. Selecione um arquivo PDF." }
  }
  if (arquivo.size <= 0 || arquivo.size > 20 * 1024 * 1024) {
    return { success: false, message: "O PDF deve ter tamanho maior que zero e no máximo 20 MB." }
  }
  const assinatura = new TextDecoder().decode(await arquivo.slice(0, 5).arrayBuffer())
  if (assinatura !== "%PDF-") {
    return { success: false, message: "O arquivo não possui uma assinatura PDF válida." }
  }
  return { success: true, message: "Documento validado. Pronto para envio." }
}
