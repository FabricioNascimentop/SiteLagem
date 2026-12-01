import PaineisClient from "./client";

type Dashboard = {
  id: number;
  titulo: string;
  descricao: string | null;
  imagem_url: string | null;
  url_dashboard: string;
};

export default function Paineis({ dashboards }: { dashboards: Dashboard[] }) {
  return <PaineisClient dashboards={dashboards} />;
}
