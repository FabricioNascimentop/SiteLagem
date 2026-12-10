import { redirect } from "next/navigation"
import { getUsuarioLogado } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import PublisEditClient from "../publis/publisEditClient"

export default async function TrabalhosEdit() {
  const usuario = await getUsuarioLogado()
  if (!usuario) redirect("/usuarios/login")

  const [publicacoes, membrosDisponiveis] = await Promise.all([
    prisma.publicacao.findMany({
      where: { tipo_publicacao: { not: "Materia" } },
      orderBy: [{ ano: "desc" }, { id: "desc" }],
    }),
    prisma.usuarios.findMany({
      where: { ativo: true },
      select: { id: true, nome: true, sobrenome: true, tipo_membro: true },
      orderBy: [{ nome: "asc" }, { sobrenome: "asc" }],
    }),
  ])

  return <PublisEditClient publicacoes={publicacoes} membrosDisponiveis={membrosDisponiveis} modo="trabalhos" />
}
