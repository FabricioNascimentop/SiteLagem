'use client'

import { useMemo, useState, useTransition, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { publicacao } from "@/generated/prisma/client"
import CardArtigo from "@/components/Cards/CardTrabalho"
import { criarPublicacao, editarPublicacao, excluirPublicacao } from "@/actions/publicacao"
import { uploadDocumentoPublicacao, validarDocumento } from "@/actions/documentos"
import styles from "./style.module.scss"

type Publicacao = publicacao
type Membro = { id: number; nome: string; sobrenome: string | null; tipo_membro: string }
type Tipo = "Artigo" | "Tcc" | "Tese" | "Dissertacao" | "Outro" | "Materia" | "Livro"
type Draft = {
  titulo: string; tipo_publicacao: Tipo; ano: string; status: "RASCUNHO" | "PUBLICADO"
  autores: string[]; membros: number[]; resumo: string; keywords: string[]; url_documento: string
}

const TIPOS: { value: Tipo; label: string }[] = [
  { value: "Artigo", label: "Artigo" }, { value: "Tcc", label: "TCC" },
  { value: "Tese", label: "Tese" }, { value: "Dissertacao", label: "Dissertação" },
  { value: "Livro", label: "Livro" }, { value: "Materia", label: "Matéria" }, { value: "Outro", label: "Outro" },
]

function criarDraft(item?: Publicacao | null, tipoPadrao: Tipo = "Artigo"): Draft {
  const membros = Array.isArray(item?.membros) ? item.membros.filter((id): id is number => typeof id === "number") : []
  return {
    titulo: item?.titulo ?? "", tipo_publicacao: (item?.tipo_publicacao as Tipo) || tipoPadrao,
    ano: item?.ano?.toString() ?? "", status: item?.status === "PUBLICADO" ? "PUBLICADO" : "RASCUNHO",
    autores: item?.autores ? item.autores.split(",").map((nome) => nome.trim()).filter(Boolean) : [], membros, resumo: item?.resumo ?? "",
    keywords: item?.keywords ?? [], url_documento: item?.url_documento ?? "",
  }
}

function rotuloTipo(tipo: string) {
  return TIPOS.find((item) => item.value === tipo)?.label ?? tipo
}

export default function PublisEditClient({ publicacoes, membrosDisponiveis, modo = "publicacoes" }: { publicacoes: Publicacao[]; membrosDisponiveis: Membro[]; modo?: "publicacoes" | "noticias" | "trabalhos" }) {
  const router = useRouter()
  const tipoInicial: Tipo = modo === "noticias" ? "Materia" : "Artigo"
  const tiposDisponiveis = modo === "noticias" ? TIPOS.filter((tipo) => tipo.value === "Materia") : modo === "trabalhos" ? TIPOS.filter((tipo) => tipo.value !== "Materia") : TIPOS
  const tituloSecao = modo === "noticias" ? "Notícias" : modo === "trabalhos" ? "Trabalhos" : "Publicações"
  const [selecionada, setSelecionada] = useState<Publicacao | null>(null)
  const [criando, setCriando] = useState(false)
  const [draft, setDraft] = useState<Draft>(() => criarDraft(null, tipoInicial))
  const [busca, setBusca] = useState("")
  const [feedback, setFeedback] = useState("")
  const [isPending, startTransition] = useTransition()
  const [uploadando, setUploadando] = useState(false)
  const [arquivoNome, setArquivoNome] = useState("")
  const [arquivoTamanho, setArquivoTamanho] = useState("")
  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null)
  const [chaveInputPDF, setChaveInputPDF] = useState(0)

  const listaFiltrada = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR")
    if (!termo) return publicacoes
    return publicacoes.filter((item) => {
      const nomesMembros = membrosDisponiveis.filter((m) => (Array.isArray(item.membros) ? item.membros : []).includes(m.id))
        .map((m) => `${m.nome} ${m.sobrenome ?? ""}`).join(" ")
      return [item.titulo, item.autores ?? "", nomesMembros].join(" ").toLocaleLowerCase("pt-BR").includes(termo)
    })
  }, [publicacoes, busca, membrosDisponiveis])

  function atualizar<K extends keyof Draft>(campo: K, valor: Draft[K]) {
    setDraft((atual) => ({ ...atual, [campo]: valor }))
  }

  function selecionarPublicacao(item: Publicacao) {
    setSelecionada(item); setCriando(false); setDraft(criarDraft(item, tipoInicial)); setFeedback("")
    setArquivoNome(""); setArquivoTamanho(""); setArquivoSelecionado(null); setChaveInputPDF((valor) => valor + 1)
  }

  function novaPublicacao() {
    setSelecionada(null); setCriando(true); setDraft(criarDraft(null, tipoInicial)); setFeedback("")
    setArquivoNome(""); setArquivoTamanho(""); setArquivoSelecionado(null)
  }

  function cancelar() {
    setSelecionada(null); setCriando(false); setDraft(criarDraft(null, tipoInicial)); setFeedback("")
    setArquivoNome(""); setArquivoTamanho(""); setArquivoSelecionado(null)
  }

  function selecionarPDF(arquivo?: File) {
    if (!arquivo) return
    setFeedback("")
    setArquivoSelecionado(arquivo)
  }

  async function enviarPDF() {
    if (!arquivoSelecionado) return
    setUploadando(true)
    const dados = new FormData(); dados.set("arquivo", arquivoSelecionado)
    try {
      const validacao = await validarDocumento(dados)
      if (!validacao.success) { setFeedback(validacao.message); return }
      const resultado = await uploadDocumentoPublicacao(dados)
      setFeedback(resultado.message)
      if (resultado.success && resultado.url) {
        atualizar("url_documento", resultado.url)
        setArquivoNome(arquivoSelecionado.name)
        setArquivoTamanho(arquivoSelecionado.size < 1024 * 1024 ? `${(arquivoSelecionado.size / 1024).toFixed(1)} KB` : `${(arquivoSelecionado.size / 1024 / 1024).toFixed(2)} MB`)
        setArquivoSelecionado(null); setChaveInputPDF((valor) => valor + 1)
      }
    } catch { setFeedback("Falha ao enviar o PDF.") }
    finally { setUploadando(false) }
  }

  function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const dados = new FormData()
    dados.set("titulo", draft.titulo); dados.set("tipo_publicacao", draft.tipo_publicacao)
    dados.set("ano", draft.ano); dados.set("status", draft.status); dados.set("autores", JSON.stringify(draft.autores.filter((nome) => nome.trim())))
    dados.set("membros", JSON.stringify(draft.membros)); dados.set("resumo", draft.resumo)
    dados.set("keywords", JSON.stringify(draft.keywords.filter((palavra) => palavra.trim()))); dados.set("url_documento", draft.url_documento)

    startTransition(async () => {
      const resultado = selecionada ? await editarPublicacao(selecionada.id, dados, modo) : await criarPublicacao(dados, modo)
      setFeedback(resultado.message)
      if (resultado.success) {
        // Mantém o editor aberto e o feedback visível; no cadastro, limpa o formulário para outro registro.
        if (!selecionada) {
          setDraft(criarDraft(null, tipoInicial))
          setArquivoNome(""); setArquivoTamanho(""); setArquivoSelecionado(null)
        }
        router.refresh()
      }
    })
  }

  function excluir(id: number) {
    if (!window.confirm("Tem certeza que deseja excluir esta publicação? Essa ação não pode ser desfeita.")) return
    startTransition(async () => {
      const resultado = await excluirPublicacao(id, modo)
      if (resultado.success && selecionada?.id === id) {
        setSelecionada(null); setCriando(false); setDraft(criarDraft(null, tipoInicial))
        setArquivoNome(""); setArquivoTamanho(""); setArquivoSelecionado(null)
      }
      setFeedback(resultado.message)
      if (resultado.success) router.refresh()
    })
  }

  const editorAtivo = criando || selecionada !== null
  const autoresPreview = [
    ...draft.autores.map((nome) => nome.trim()).filter(Boolean),
    ...membrosDisponiveis.filter((m) => draft.membros.includes(m.id)).map((m) => `${m.nome} ${m.sobrenome ?? ""}`.trim()),
  ]
  const tipoPreview = draft.tipo_publicacao === "Dissertacao" ? "Dissertação" : draft.tipo_publicacao === "Materia" ? "Matéria" : draft.tipo_publicacao

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <Link href="/editar" className={styles.voltar}>← Painel</Link>
        <div className={styles.headerTitulo}><span>LAGEM</span><i /><span>GERENCIAR {tituloSecao.toLocaleUpperCase("pt-BR")}</span></div>
        <span className={styles.contador}>{publicacoes.length} {modo === "noticias" ? (publicacoes.length === 1 ? "notícia" : "notícias") : modo === "trabalhos" ? (publicacoes.length === 1 ? "trabalho" : "trabalhos") : (publicacoes.length === 1 ? "publicação" : "publicações")}</span>
      </header>

      <section className={styles.workspace}>
        <aside className={styles.listaPainel}>
          <div className={styles.listaTopo}>
            <div><span className={styles.sobretitulo}>{modo === "noticias" ? "COMUNICAÇÃO INSTITUCIONAL" : "PRODUÇÃO CIENTÍFICA"}</span><h1>{tituloSecao}</h1><p>Selecione um item para editar.</p></div>
            <button type="button" className={styles.novoBotao} onClick={novaPublicacao}><span>+</span> {modo === "noticias" ? "Nova notícia" : modo === "trabalhos" ? "Novo trabalho" : "Nova"}</button>
          </div>

          <label className={styles.busca}>
            <span aria-hidden="true">⌕</span>
            <input value={busca} onChange={(event) => setBusca(event.target.value)} placeholder={modo === "noticias" ? "Buscar notícia..." : "Buscar por título ou autor..."} aria-label="Buscar por título ou autor" />
            {busca && <button type="button" onClick={() => setBusca("")} aria-label="Limpar busca">×</button>}
          </label>

          <div className={styles.listaCards}>
            {listaFiltrada.length === 0 ? <div className={styles.listaVazia}><span>—</span><p>{busca ? (modo === "noticias" ? "Nenhuma notícia encontrada." : modo === "trabalhos" ? "Nenhum trabalho encontrado." : "Nenhuma publicação encontrada.") : (modo === "noticias" ? "Nenhuma notícia cadastrada." : modo === "trabalhos" ? "Nenhum trabalho cadastrado." : "Nenhuma publicação cadastrada.")}</p></div> :
              listaFiltrada.map((item) => (
                <article key={item.id} className={`${styles.publicacaoItem} ${selecionada?.id === item.id ? styles.publicacaoAtiva : ""}`}>
                  <button type="button" className={styles.publicacaoSelecionar} onClick={() => selecionarPublicacao(item)} aria-pressed={selecionada?.id === item.id}>
                    <span className={styles.itemTipo}>{rotuloTipo(item.tipo_publicacao)}</span>
                    <strong>{item.titulo}</strong>
                    <span className={styles.itemMeta}>{item.ano ?? "Ano não informado"} <i /> <span className={item.status === "PUBLICADO" ? styles.statusPublicado : styles.statusRascunho}><b />{item.status === "PUBLICADO" ? "Publicado" : "Rascunho"}</span></span>
                  </button>
                  <div className={styles.acoesItem}>
                    <button type="button" onClick={() => selecionarPublicacao(item)} disabled={isPending} aria-label={`Editar ${item.titulo}`} title="Editar">✎</button>
                    <button type="button" onClick={() => excluir(item.id)} disabled={isPending} aria-label={`Excluir ${item.titulo}`} title="Excluir">×</button>
                  </div>
                </article>
              ))
            }
          </div>
          <div className={styles.listaRodape}><i /> Rascunhos ficam visíveis apenas neste painel.</div>
        </aside>

        <section className={styles.editorPainel}>
          {!editorAtivo ? (
            <div className={styles.editorVazio}>
              <div className={styles.iconeVazio}>▤</div><span className={styles.sobretitulo}>EDITOR DE CONTEÚDO</span>
              <h2>Escolha {modo === "noticias" ? "uma notícia" : modo === "trabalhos" ? "um trabalho" : "uma publicação"}</h2><p>Selecione um item na lista ao lado para editar, ou crie um novo registro.</p>
              <button type="button" className={styles.botaoPrimario} onClick={novaPublicacao}>+ Cadastrar {modo === "noticias" ? "notícia" : modo === "trabalhos" ? "trabalho" : "publicação"}</button>
              {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
            </div>
          ) : (
            <div className={styles.editorConteudo} key={selecionada?.id ?? "nova"}>
              <div className={styles.editorTopo}>
                <div><span className={styles.sobretitulo}>{criando ? "NOVO CONTEÚDO" : (modo === "noticias" ? "EDITANDO NOTÍCIA" : modo === "trabalhos" ? "EDITANDO TRABALHO" : "EDITANDO PUBLICAÇÃO")}</span><h2>{criando ? (modo === "noticias" ? "Nova notícia" : modo === "trabalhos" ? "Novo trabalho" : "Nova publicação") : draft.titulo}</h2><p>{criando ? "Preencha os dados e escolha se deseja salvar como rascunho ou publicar." : "As alterações na página pública dependem do status selecionado."}</p></div>
                <span className={styles.editorTag}>{criando ? "NOVA" : `#${selecionada?.id}`}</span>
              </div>

              <form className={styles.formulario} onSubmit={salvar}>
                <section className={styles.grupo}>
                  <div className={styles.grupoTitulo}><span>01</span><div><h3>Informações principais</h3><p>Identificação e visibilidade do conteúdo</p></div></div>
                  <div className={styles.campo}><label htmlFor="titulo">Título <b>*</b></label><input id="titulo" value={draft.titulo} onChange={(e) => atualizar("titulo", e.target.value)} required maxLength={240} placeholder="Título do conteúdo" /></div>
                  <div className={styles.duasColunas}>
                    <div className={styles.campo}>{modo === "noticias" ? <><label htmlFor="tipo_publicacao">Categoria</label><input id="tipo_publicacao" value="Matéria" readOnly /></> : <><label htmlFor="tipo_publicacao">Tipo de publicação <b>*</b></label><select id="tipo_publicacao" value={draft.tipo_publicacao} onChange={(e) => atualizar("tipo_publicacao", e.target.value as Tipo)}>{tiposDisponiveis.map((tipo) => <option key={tipo.value} value={tipo.value}>{tipo.label}</option>)}</select></>}</div>
                    <div className={styles.campo}><label htmlFor="ano">Ano</label><input id="ano" type="number" min="1900" max={new Date().getFullYear() + 1} value={draft.ano} onChange={(e) => atualizar("ano", e.target.value)} placeholder="Ex.: 2026" /></div>
                  </div>
                  <div className={styles.campo}><label htmlFor="status">Status de publicação</label><select id="status" value={draft.status} onChange={(e) => atualizar("status", e.target.value as Draft["status"])}><option value="RASCUNHO">Rascunho — somente no painel</option><option value="PUBLICADO">Publicado — exibir na página pública</option></select><small>Salvar não publica automaticamente. A visibilidade depende desta escolha.</small></div>
                </section>

                <section className={styles.grupo}>
                  <div className={styles.grupoTitulo}><span>02</span><div><h3>Autoria</h3><p>Autores externos e membros vinculados ao LAGEM</p></div></div>
                  <div className={styles.campo}>
                    <span className={styles.label}>Autores externos</span>
                    <small>Adicione cada autor em um campo separado.</small>
                    <div className={styles.listaCampos}>
                      {draft.autores.map((autor, index) => <div className={styles.itemCampo} key={index}>
                        <input aria-label={`Autor ${index + 1}`} value={autor} onChange={(e) => atualizar("autores", draft.autores.map((valor, i) => i === index ? e.target.value : valor))} placeholder={`Nome do autor ${index + 1}`} />
                        <button type="button" onClick={() => atualizar("autores", draft.autores.filter((_, i) => i !== index))} aria-label={`Remover autor ${index + 1}`}>×</button>
                      </div>)}
                    </div>
                    <button type="button" className={styles.botaoAdicionar} onClick={() => atualizar("autores", [...draft.autores, ""])}>+ Adicionar autor</button>
                  </div>
                  <div className={styles.campo}><span className={styles.label}>Membros vinculados ao LAGEM</span>
                    {membrosDisponiveis.length === 0 ? <small>Nenhum membro ativo cadastrado.</small> :
                      <div className={styles.membrosGrid}>{membrosDisponiveis.map((membro) => <label key={membro.id} className={styles.membroOpcao}><input type="checkbox" checked={draft.membros.includes(membro.id)} onChange={(e) => atualizar("membros", e.target.checked ? [...draft.membros, membro.id] : draft.membros.filter((id) => id !== membro.id))} /><span>{membro.nome} {membro.sobrenome ?? ""}<small>{membro.tipo_membro}</small></span></label>)}</div>}
                  </div>
                </section>

                <section className={styles.grupo}>
                  <div className={styles.grupoTitulo}><span>03</span><div><h3>Conteúdo</h3><p>Resumo e indexação da produção</p></div></div>
                  <div className={styles.campo}><label htmlFor="resumo">Resumo</label><textarea id="resumo" rows={5} maxLength={3000} value={draft.resumo} onChange={(e) => atualizar("resumo", e.target.value)} placeholder="Apresente brevemente o conteúdo da publicação..." /></div>
                  <div className={styles.campo}>
                    <span className={styles.label}>Palavras-chave</span>
                    <small>Cadastre uma palavra-chave por campo.</small>
                    <div className={styles.listaCampos}>
                      {draft.keywords.map((palavra, index) => <div className={styles.itemCampo} key={index}>
                        <input aria-label={`Palavra-chave ${index + 1}`} value={palavra} onChange={(e) => atualizar("keywords", draft.keywords.map((valor, i) => i === index ? e.target.value : valor))} placeholder={`Palavra-chave ${index + 1}`} />
                        <button type="button" onClick={() => atualizar("keywords", draft.keywords.filter((_, i) => i !== index))} aria-label={`Remover palavra-chave ${index + 1}`}>×</button>
                      </div>)}
                    </div>
                    <button type="button" className={styles.botaoAdicionar} onClick={() => atualizar("keywords", [...draft.keywords, ""])}>+ Adicionar palavra-chave</button>
                  </div>
                </section>

                <section className={styles.grupo}>
                  <div className={styles.grupoTitulo}><span>04</span><div><h3>Documento</h3><p>Arquivo PDF ou endereço externo</p></div></div>
                  <div className={styles.campo}><label htmlFor="documento">Arquivo PDF</label><input key={chaveInputPDF} id="documento" type="file" accept="application/pdf,.pdf" onChange={(e) => selecionarPDF(e.target.files?.[0])} disabled={uploadando || isPending} /><small>Selecione um PDF de até 20 MB. A validação acontece antes do envio.</small>
                    {arquivoSelecionado && <div className={styles.uploadAcao}><strong>{arquivoSelecionado.name}</strong><div><button type="button" className={styles.cancelarBotao} onClick={() => { setArquivoSelecionado(null); setChaveInputPDF((valor) => valor + 1); setFeedback("") }} disabled={uploadando}>Remover</button><button type="button" className={styles.botaoPrimario} onClick={enviarPDF} disabled={uploadando || isPending}>{uploadando ? "Validando e enviando..." : "Enviar arquivo"}</button></div></div>}
                  </div>
                  {(arquivoNome || arquivoTamanho) && <div className={styles.arquivoInfo}><strong>{arquivoNome}</strong><span>{arquivoTamanho}</span></div>}
                  <div className={styles.campo}><label htmlFor="url_documento">URL externa ou caminho do PDF</label><input id="url_documento" value={draft.url_documento} onChange={(e) => atualizar("url_documento", e.target.value)} placeholder="https://... ou /documentos/arquivo.pdf" /></div>
                  {draft.url_documento && <div className={styles.documentoPreview}><span>DOCUMENTO ASSOCIADO</span><strong>{draft.url_documento.split("/").pop()}</strong><a href={draft.url_documento} target="_blank" rel="noreferrer">Abrir documento ↗</a></div>}
                </section>

                <section className={styles.preview}>
                  <div className={styles.previewTopo}><div><span className={styles.sobretitulo}>VISUALIZAÇÃO</span><h3>Prévia do conteúdo</h3></div><span>Atualizada em tempo real</span></div>
                  <div className={styles.previewCard}>
                    <CardArtigo titulo={draft.titulo || "Título da publicação"} autores={autoresPreview.length ? autoresPreview : ["Autores do conteúdo"]} ano={draft.ano || "Ano"} Tipo={tipoPreview as "Artigo" | "Tcc" | "Tese" | "Dissertação" | "Outro" | "Matéria" | "Livro"} resumo={draft.resumo || "O resumo aparecerá nesta área."} href={draft.url_documento || "#"} keywords={draft.keywords.filter((item) => item.trim())} srcDoc={draft.url_documento} />
                  </div>
                </section>

                {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
                <div className={styles.formRodape}>
                  <span><i /> O status selecionado determina a visibilidade.</span>
                  <div><button type="button" className={styles.cancelarBotao} onClick={cancelar} disabled={isPending || uploadando}>Cancelar</button><button type="submit" className={styles.botaoPrimario} disabled={isPending || uploadando || !!arquivoSelecionado}>{isPending ? "Salvando..." : criando ? `Salvar ${modo === "noticias" ? "notícia" : modo === "trabalhos" ? "trabalho" : "publicação"}` : "Salvar alterações"}</button></div>
                </div>
              </form>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}
