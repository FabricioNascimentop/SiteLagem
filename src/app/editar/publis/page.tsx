import { redirect } from "next/navigation"
import { getUsuarioLogado } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import PublisEditClient from "./publisEditClient"

export default async function PublisEdit() {
  const usuario = await getUsuarioLogado()
  if (!usuario) redirect("/usuarios/login")

  const [publicacoes, membros] = await Promise.all([
    prisma.publicacao.findMany({ orderBy: [{ ano: "desc" }, { id: "desc" }] }),
    prisma.usuarios.findMany({
      where: { ativo: true },
      select: { id: true, nome: true, sobrenome: true, tipo_membro: true },
      orderBy: [{ nome: "asc" }, { sobrenome: "asc" }],
    }),
  ])

  return <PublisEditClient publicacoes={publicacoes} membrosDisponiveis={membros} />
}
