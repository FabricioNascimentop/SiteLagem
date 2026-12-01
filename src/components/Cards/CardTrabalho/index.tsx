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

export default function CardArtigo({
    titulo,
    autores,
    ano,
    Tipo,
    resumo,
    href = "#",
    keywords = [],
    imagem
}: CardArtigoProps) {
    const estiloTipo = estilosPorTipo[Tipo] ?? estilosPorTipo.Outro;

    return (
        <article className={`${styles.card} ${estiloTipo} ${imagem ? styles.cardComImagem : ""}`}>
            {imagem && (
                <div className={styles.imageWrap}>
                    <img className={styles.image} src={imagem} alt="" loading="lazy" />
                </div>
            )}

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