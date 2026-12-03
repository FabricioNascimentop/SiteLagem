"use client";

import dynamic from "next/dynamic";
import styles from "./style.module.scss";

interface CardArtigoProps {
    id?: number;
    titulo: string;
    autores: string[];
    ano: string;
    Tipo: "Artigo" | "Tcc" | "Tese" | "Dissertação" | "Outro" | "Matéria" | "Livro";
    resumo: string;
    href?: string;
    keywords?: string[];
    srcDoc: string;
    imagem?: string;
}

const estilosPorTipo: Record<CardArtigoProps["Tipo"], string> = {
    Artigo: styles.tipoArtigo,
    Tcc: styles.tipoTcc,
    Tese: styles.tipoTese,
    Dissertação: styles.tipoDissertacao,
    Outro: styles.tipoOutro,
    Matéria: styles.tipoMateria,
    Livro: styles.tipoLivro
};

// O React-PDF depende do navegador. O dynamic com ssr:false evita
// que o PDF.js seja executado durante a renderização no servidor.
const PdfPrimeiraPagina = dynamic(
    () =>
        import("react-pdf").then(({ Document, Page, pdfjs }) => {
            pdfjs.GlobalWorkerOptions.workerSrc = new URL(
                "pdfjs-dist/build/pdf.worker.min.mjs",
                import.meta.url
            ).toString();

            return function PdfPreview({ arquivo }: { arquivo: string }) {
                return (
                    <Document
                        file={arquivo}
                        loading={<span>Carregando prévia...</span>}
                        error={<span>Prévia do PDF indisponível</span>}
                    >
                        <Page
                            pageNumber={1}
                            width={560}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                            canvasRef={(canvas) => {
                                if (canvas) {
                                    canvas.style.width = "100%";
                                    canvas.style.height = "auto";
                                    canvas.style.display = "block";
                                }
                            }}
                        />
                    </Document>
                );
            };
        }),
    {
        ssr: false,
        loading: () => <span>Carregando prévia...</span>
    }
);

export default function CardArtigo({
    titulo,
    autores,
    ano,
    Tipo,
    resumo,
    href = "#",
    keywords = [],
    srcDoc,
    imagem
}: CardArtigoProps) {
    const estiloTipo = estilosPorTipo[Tipo] ?? estilosPorTipo.Outro;
    const documentoPDF = typeof srcDoc === "string" && srcDoc.trim().length > 0
        ? srcDoc.trim()
        : null;

    return (
        <article className={`${styles.card} ${estiloTipo} ${documentoPDF || imagem ? styles.cardComImagem : ""}`}>
            {documentoPDF ? (
                <div
                    className={styles.imageWrap}
                    style={{
                        aspectRatio: "0.707",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "flex-start",
                        padding: "12px 12px 0"
                    }}
                    aria-label="Pré-visualização da primeira página do PDF"
                >
                    <div style={{ width: "100%", overflow: "hidden" }}>
                        <PdfPrimeiraPagina arquivo={documentoPDF} />
                    </div>
                </div>
            ) : imagem ? (
                <div className={styles.imageWrap}>
                    <img className={styles.image} src={imagem} alt="" loading="lazy" />
                </div>
            ) : null}

            <div className={styles.content}>
                <div className={styles.topMeta}>
                    <span className={styles.typeTag}>{Tipo}</span>
                    <span className={styles.year}>{ano}</span>
                </div>

                <h3 className={styles.title}>
                    <a href={href}>{titulo}</a>
                </h3>

                <p className={styles.autores}>{autores.join(", ")}</p>

                <p className={styles.resumo}>{resumo}</p>

                {keywords.length > 0 && (
                    <div className={styles.tags}>
                        {keywords.slice(0, 4).map((kw) => (
                            <span key={kw} className={styles.tag}>{kw}</span>
                        ))}
                    </div>
                )}

                <a href={href} className={styles.cta}>
                    <span>Acessar publicação</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18" aria-hidden="true">
                        <path d="M14 3h7v7" />
                        <path d="M10 14 21 3" />
                        <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
                    </svg>
                </a>
            </div>
        </article>
    );
}
