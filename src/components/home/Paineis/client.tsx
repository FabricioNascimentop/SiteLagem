"use client";

import styles from "./page.module.scss";
import CardBI from "@/components/Cards/CardBI";

type Dashboard = {
  id: number;
  titulo: string;
  descricao: string | null;
  imagem_url: string | null;
  url_dashboard: string;
};

export default function PaineisClient({ dashboards }: { dashboards: Dashboard[] }) {
  if (!dashboards.length) return null;

  return (
    <section id="bis" className={styles.section} aria-labelledby="paineis-titulo">
      <header className={styles.header}>
        <h2 id="paineis-titulo">Nossos Trabalhos</h2>
        <p>Explore os painéis interativos desenvolvidos pelo grupo.</p>
      </header>

      <div className={styles.grid}>
        {dashboards.map((dashboard) => (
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
    </section>
  );
}
