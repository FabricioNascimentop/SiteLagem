"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import styles from "./style.module.scss";

type CardBIProps = {
  id: number;
  titulo: string;
  descricao: string;
  srcImage: string;
  alt: string;
  link: string;
};

const PARAM = "painel";

export default function CardBI({ id, titulo, descricao, srcImage, alt, link }: CardBIProps) {
  console.log(srcImage)

  const [modalAberto, setModalAberto] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [iframeCarregado, setIframeCarregado] = useState(false);
  const cardRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLElement>(null);
  const abriuPeloCard = useRef(false);

  useEffect(() => setMounted(true), []);

  // Permite links compartilháveis e sincroniza a seleção com o histórico do navegador.
  useEffect(() => {
    if (!mounted) return;

    const sincronizarURL = () => {
      const selecionado = new URLSearchParams(window.location.search).get(PARAM);
      setModalAberto(selecionado === String(id));
    };

    sincronizarURL();
    window.addEventListener("popstate", sincronizarURL);
    return () => window.removeEventListener("popstate", sincronizarURL);
  }, [mounted, id]);

  // Foco, Escape e bloqueio de rolagem enquanto o diálogo está ativo.
  useEffect(() => {
    if (!modalAberto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modalRef.current?.focus();

    const lidarComTeclado = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        fecharModal();
      }

      if (event.key === "Tab" && modalRef.current) {
        const elementos = modalRef.current.querySelectorAll<HTMLElement>(
          'button, iframe, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const focaveis = Array.from(elementos).filter((el) => !el.hasAttribute("disabled"));
        if (!focaveis.length) return;

        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];

        if (event.shiftKey && document.activeElement === primeiro) {
          event.preventDefault();
          ultimo.focus();
        } else if (!event.shiftKey && document.activeElement === ultimo) {
          event.preventDefault();
          primeiro.focus();
        }
      }
    };

    window.addEventListener("keydown", lidarComTeclado);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", lidarComTeclado);
    };
  }, [modalAberto]);

  useEffect(() => {
    if (!modalAberto) {
      if (mounted) cardRef.current?.focus();
      setIframeCarregado(false);
    }
  }, [modalAberto, mounted]);

  function abrirModal() {
    abriuPeloCard.current = true;
    const url = new URL(window.location.href);
    url.searchParams.set(PARAM, String(id));
    window.history.pushState({ painel: id }, "", url);
    setModalAberto(true);
  }

  function fecharModal() {
    const url = new URL(window.location.href);
    if (url.searchParams.get(PARAM) === String(id)) {
      if (abriuPeloCard.current) {
        abriuPeloCard.current = false;
        window.history.back();
      } else {
        url.searchParams.delete(PARAM);
        window.history.replaceState(window.history.state, "", url);
        setModalAberto(false);
      }
    } else {
      setModalAberto(false);
    }
  }

  return (
    <>
      <article className={styles.card}>
        <button
          ref={cardRef}
          type="button"
          className={styles.abrirCard}
          onClick={abrirModal}
          aria-haspopup="dialog"
          aria-label={`Explorar painel: ${titulo}`}
        >
          <span className={styles.imagemContainer}>
            {srcImage ? (
              <Image
                src={srcImage}
                alt={alt}
                width={900}
                height={506}
                sizes="(max-width: 680px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className={styles.imagem}
              />
            ) : (
              <span className={styles.fallbackImagem}>
                <span aria-hidden="true">▥</span>
                <span>Prévia indisponível</span>
              </span>
            )}
            <span className={styles.etiqueta}>Dashboard interativo</span>
            <span className={styles.sobreImagem}>Explorar painel <span aria-hidden="true">↗</span></span>
          </span>

          <span className={styles.conteudo}>
            <span className={styles.titulo}>{titulo}</span>
            <span className={styles.descricao}>{descricao || "Consulte o painel interativo para explorar os dados."}</span>
            <span className={styles.acao}>Explorar painel <span aria-hidden="true">↗</span></span>
          </span>
        </button>
      </article>

      {mounted && modalAberto && createPortal(
        <div className={styles.overlay} onMouseDown={(event) => {
          if (event.target === event.currentTarget) fecharModal();
        }}>
          <section
            ref={modalRef}
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`titulo-modal-${id}`}
            tabIndex={-1}
          >
            <header className={styles.barraModal}>
              <div className={styles.identidadeModal}>
                <span className={styles.subtitulo}>LAGEM / PAINEL INTERATIVO</span>
                <h2 id={`titulo-modal-${id}`}>{titulo}</h2>
              </div>
              <button type="button" className={styles.fechar} onClick={fecharModal} aria-label="Fechar painel">
                <span aria-hidden="true">×</span>
              </button>
            </header>

            <div className={styles.areaBI}>
              {!iframeCarregado && (
                <div className={styles.carregando} role="status">
                  <span className={styles.spinner} aria-hidden="true" />
                  <span>Carregando painel...</span>
                </div>
              )}
              <iframe
                src={link}
                title={`Painel interativo: ${titulo}`}
                className={styles.iframe}
                allowFullScreen
                onLoad={() => setIframeCarregado(true)}
              />
            </div>

            {descricao && <footer className={styles.descricaoModal}>{descricao}</footer>}
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
