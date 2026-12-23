import { useEffect, useRef, useState } from "react";

/** Devuelve el valor cuando deja de cambiar durante `ms`. */
export function useReposado(valor, ms) {
  const [reposado, setReposado] = useState(valor);
  useEffect(() => {
    const espera = setTimeout(() => setReposado(valor), ms);
    return () => clearTimeout(espera);
  }, [valor, ms]);
  return reposado;
}

/** Sigue al valor, pero cambia como mucho una vez cada `ms`. */
export function useEspaciado(valor, ms) {
  const [espaciado, setEspaciado] = useState(valor);
  const ultimo = useRef(0);
  useEffect(() => {
    const falta = Math.max(0, ultimo.current + ms - Date.now());
    const espera = setTimeout(() => {
      ultimo.current = Date.now();
      setEspaciado(valor);
    }, falta);
    return () => clearTimeout(espera);
  }, [valor, ms]);
  return espaciado;
}
