import { useEffect, useId, useRef } from "react";

/** Diálogo modal nativo: el navegador atrapa el foco y cierra con Escape. */
export default function Dialogo({ titulo, alCerrar, children }) {
  const dialogo = useRef(null);
  const idTitulo = useId();

  useEffect(() => {
    const elemento = dialogo.current;
    elemento.showModal();
    return () => elemento.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
    >
      <header>
        <h2 id={idTitulo}>{titulo}</h2>
        <button type="button" className="boton-texto" onClick={alCerrar}>
          Cerrar
        </button>
      </header>
      {children}
    </dialog>
  );
}
