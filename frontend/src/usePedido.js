import { useCallback, useEffect, useRef, useState } from "react";
import { obtener } from "./api.js";

/**
 * Lee una ruta de la API y conserva los datos anteriores mientras llegan los
 * nuevos. Al arrastrar la línea de tiempo hay varios pedidos en vuelo: se
 * muestran a medida que llegan, y uno viejo nunca reemplaza a uno más nuevo.
 */
export function usePedido(ruta) {
  const [estado, setEstado] = useState({ datos: null, error: null, ruta: null });
  const ultimoEnviado = useRef(0);
  const ultimoMostrado = useRef(0);

  const cargar = useCallback(async () => {
    const turno = ++ultimoEnviado.current;
    let siguiente;
    try {
      siguiente = { datos: await obtener(ruta), error: null, ruta };
    } catch (error) {
      siguiente = { datos: null, error, ruta };
    }
    if (turno < ultimoMostrado.current) return;
    ultimoMostrado.current = turno;
    setEstado(siguiente);
  }, [ruta]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return { ...estado, cargando: estado.ruta !== ruta, recargar: cargar };
}
