import { createContext, useCallback, useContext, useRef, useState } from "react";

const DURACION_MS = 5000;
const ContextoAvisos = createContext(() => {});

/** Devuelve una función que muestra un mensaje breve al pie de la pantalla. */
export const useAvisar = () => useContext(ContextoAvisos);

export function ProveedorAvisos({ children }) {
  const [aviso, setAviso] = useState(null);
  const espera = useRef(null);

  const avisar = useCallback((texto) => {
    clearTimeout(espera.current);
    setAviso({ texto, id: Date.now() });
    espera.current = setTimeout(() => setAviso(null), DURACION_MS);
  }, []);

  return (
    <ContextoAvisos value={avisar}>
      {children}
      <div className="avisos" role="status">
        {aviso && <p key={aviso.id}>{aviso.texto}</p>}
      </div>
    </ContextoAvisos>
  );
}
