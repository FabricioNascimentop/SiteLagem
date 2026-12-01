"use client";

import { useState } from "react";
import styles from "./style.module.scss";
import CardArtigo from "@/components/Cards/CardTrabalho";

type TipoArtigo = "Artigo" | "Tcc" | "Tese" | "Dissertação" | "Outro" | "Matéria" | "Livro";
type PropsArtigos = { id: number; titulo: string; autores: string[]; ano: string; resumo: string; href: string; keywords: string[]; Tipo: TipoArtigo; srcDoc: string; };
const tipos: TipoArtigo[] = ["Artigo", "Tcc", "Tese", "Dissertação", "Outro", "Matéria", "Livro"];

export default function Publicacoes({ Publicacoes }: { Publicacoes: PropsArtigos[] }) {
    const [tipoSelecionado, setTipoSelecionado] = useState<TipoArtigo | "Todos">("Todos");
    const [expandido, setExpandido] = useState(false);
    const quantidadeInicial = 6;
    const artigosFiltrados = tipoSelecionado === "Todos" ? Publicacoes : Publicacoes.filter((artigo) => artigo.Tipo === tipoSelecionado);
    const temMais = artigosFiltrados.length > quantidadeInicial;
    const artigosVisiveis = expandido ? artigosFiltrados : artigosFiltrados.slice(0, quantidadeInicial);

    function selecionarTipo(tipo: TipoArtigo | "Todos") {
        setTipoSelecionado(tipo);
        setExpandido(false);
    }

    return (
        <section id="pesquisas" className={styles.section}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <div className={styles.headerText}>
                        <span className={styles.eyebrow}>Produção científica</span>
                        <h2 className={styles.title}>Nossas publicações</h2>
                        <p className={styles.subtitle}>Conheça os estudos, trabalhos e produções desenvolvidos no LAGEM.</p>
                    </div>
                    <div className={styles.headerMeta} aria-hidden="true">
                        <span className={styles.metaNumber}>{Publicacoes.length.toString().padStart(2, "0")}</span>
                        <span className={styles.metaLabel}>publicações</span>
                    </div>
                </header>

                <div className={styles.content}>
                    <div className={styles.filterHeader}>
                        <span className={styles.filterLabel}>Explorar por categoria</span>
                        <span className={styles.resultCount}>{artigosFiltrados.length} {artigosFiltrados.length === 1 ? "resultado" : "resultados"}</span>
                    </div>
                    <div className={styles.Filtros} role="group" aria-label="Filtrar publicações por tipo">
                        <button type="button" className={`${styles.BtnFiltro} ${tipoSelecionado === "Todos" ? styles.BtnFiltroAtivo : ""}`} onClick={() => selecionarTipo("Todos")} aria-pressed={tipoSelecionado === "Todos"}>Todos</button>
                        {tipos.map((tipo) => (
                            <button key={tipo} type="button" className={`${styles.BtnFiltro} ${tipoSelecionado === tipo ? styles.BtnFiltroAtivo : ""}`} onClick={() => selecionarTipo(tipo)} aria-pressed={tipoSelecionado === tipo}>{tipo}</button>
                        ))}
                    </div>

                    <div className={styles.gridWrap}>
                        <div id="grid-artigos" className={`${styles.GridArtigos} ${expandido ? styles.GridExpandido : ""}`}>
                            {artigosVisiveis.map((artigo) => <CardArtigo {...artigo} key={artigo.id} />)}
                        </div>
                        {temMais && (
                            <div className={`${styles.ExpandirGrid} ${expandido ? styles.ExpandirGridExpandido : ""}`}>
                                <button type="button" className={styles.BtnExpandirGrid} onClick={() => setExpandido((estado) => !estado)} aria-expanded={expandido} aria-controls="grid-artigos">
                                    <span aria-hidden="true">{expandido ? "↑" : "↓"}</span>
                                    <span>{expandido ? "Mostrar menos" : "Ver todas as publicações"}</span>
                                </button>
                            </div>
                        )}
                        {artigosFiltrados.length === 0 && <p className={styles.SemResultados}>Nenhuma publicação encontrada nesta categoria.</p>}
                    </div>
                </div>
            </div>
        </section>
    );
}