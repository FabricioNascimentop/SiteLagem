"use client";

import { useState } from "react";
import styles from "./page.module.scss";
import CardBI from "@/components/Cards/CardBI";

type Dashboard = {
  id: number;
  titulo: string;
  descricao: string | null;
  imagem_url: string | null;
  url_dashboard: string;
};

export default function Paineis({ dashboards }: { dashboards: Dashboard[] }) {
  const [expandido, setExpandido] = useState(false);
  const quantidadeInicial = 3;

  if (!dashboards.length) return null;

  const temMais = dashboards.length > quantidadeInicial;
  const paineisVisiveis = expandido
    ? dashboards
    : dashboards.slice(0, quantidadeInicial);

  return (
    <section id="bis" className={styles.section} aria-labelledby="paineis-titulo">
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.headerText}>
            <span className={styles.eyebrow}>Visualização de dados</span>
            <h2 id="paineis-titulo" className={styles.title}>Nossos painéis</h2>
            <p className={styles.subtitle}>
              Explore os painéis interativos e indicadores desenvolvidos pelo grupo.
            </p>
          </div>
          <div className={styles.headerMeta} aria-hidden="true">
            <span className={styles.metaNumber}>{dashboards.length.toString().padStart(2, "0")}</span>
            <span className={styles.metaLabel}>painéis</span>
          </div>
        </header>

        <div className={styles.content}>
          <div className={styles.gridWrap}>
            <div
              id="grid-paineis"
              className={`${styles.grid} ${expandido ? styles.gridExpandido : ""}`}
            >
              {paineisVisiveis.map((dashboard) => (
                <CardBI
                  key={dashboard.id}
                  id={dashboard.id}
                  titulo={dashboard.titulo}
                  descricao={dashboard.descricao ?? ""}
                  srcImage={dashboard.imagem_url ?? ""}
                  alt={dashboard.titulo}
                  link={dashboard.url_dashboard}
                />
              ))}
            </div>

            {temMais && (
              <div className={`${styles.ExpandirGrid} ${expandido ? styles.ExpandirGridExpandido : ""}`}>
                <button
                  type="button"
                  className={styles.BtnExpandirGrid}
                  onClick={() => setExpandido((estado) => !estado)}
                  aria-expanded={expandido}
                  aria-controls="grid-paineis"
                >
                  <span aria-hidden="true">{expandido ? "↑" : "↓"}</span>
                  <span>{expandido ? "Mostrar menos" : "Ver todos os painéis"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
