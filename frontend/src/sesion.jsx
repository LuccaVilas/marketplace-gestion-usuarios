import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as api from "./api.js";

const ContextoSesion = createContext(null);

export const useSesion = () => useContext(ContextoSesion);

/** `cuenta` es undefined mientras se consulta, y null si nadie ingresó. */
export function ProveedorSesion({ children }) {
  const [cuenta, setCuenta] = useState(undefined);

  useEffect(() => {
    const vencer = () => setCuenta(null);
    window.addEventListener("sesion-vencida", vencer);
    api.obtener("/sesion").then(setCuenta, vencer);
    return () => window.removeEventListener("sesion-vencida", vencer);
  }, []);

  const ingresar = useCallback(
    async (credenciales) => setCuenta(await api.ingresar(credenciales)),
    [],
  );

  const salir = useCallback(async () => {
    await api.salir();
    setCuenta(null);
  }, []);

  const valor = useMemo(
    () => ({ cuenta, puedeEditar: cuenta?.rol === "rrhh", ingresar, salir }),
    [cuenta, ingresar, salir],
  );

  return <ContextoSesion value={valor}>{children}</ContextoSesion>;
}
