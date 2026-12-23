import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { conParametros } from "../api.js";
import Areas from "../componentes/Areas.jsx";
import { useAvisar } from "../componentes/Avisos.jsx";
import ErrorDeCarga from "../componentes/ErrorDeCarga.jsx";
import LineaDeTiempo from "../componentes/LineaDeTiempo.jsx";
import NuevaPersona from "../componentes/NuevaPersona.jsx";
import TablaPadron from "../componentes/TablaPadron.jsx";
import { useSesion } from "../sesion.jsx";
import { usePedido } from "../usePedido.js";
import { formatearDia } from "../utiles/fechas.js";
import { useEspaciado, useReposado } from "../utiles/useDemorado.js";

const ENTRE_PEDIDOS_MS = 150;
const REPOSO_MS = 350;

/**
 * Los filtros viven en la dirección, para poder compartirlos y volver atrás.
 * La fecha y el texto cambian muchas veces por segundo: se guardan en el
 * componente y pasan a la dirección recién cuando se quedan quietos.
 */
function useFiltros() {
  const [parametros, setParametros] = useSearchParams();
  const leer = (nombre) => parametros.get(nombre) ?? "";

  const cambiar = (cambios) =>
    setParametros(
      (previos) => {
        const nuevos = new URLSearchParams(previos);
        for (const [nombre, valor] of Object.entries(cambios)) {
          if (valor) nuevos.set(nombre, valor);
          else nuevos.delete(nombre);
        }
        return nuevos;
      },
      { replace: true, preventScrollReset: true },
    );

  return { leer, cambiar };
}

function useFiltroRapido({ leer, cambiar }, nombre) {
  const enDireccion = leer(nombre);
  const [previo, setPrevio] = useState(enDireccion);
  const [valor, setValor] = useState(enDireccion);
  const reposado = useReposado(valor, REPOSO_MS);

  // La dirección cambió desde afuera, por ejemplo con el enlace "Padrón".
  if (enDireccion !== previo) {
    setPrevio(enDireccion);
    setValor(enDireccion);
  }

  useEffect(() => {
    if (reposado === valor && reposado !== enDireccion) {
      cambiar({ [nombre]: reposado, pagina: "" });
    }
    // Solo interesa el momento en que el valor se queda quieto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reposado]);

  return [valor, setValor];
}

export default function Padron() {
  const { puedeEditar } = useSesion();
  const avisar = useAvisar();
  const navegar = useNavigate();
  const [creando, setCreando] = useState(false);

  const filtros = useFiltros();
  const [fecha, setFecha] = useFiltroRapido(filtros, "fecha");
  const [buscar, setBuscar] = useFiltroRapido(filtros, "buscar");
  const area = filtros.leer("area");
  const estado = filtros.leer("estado");
  const orden = filtros.leer("orden") || "apellido";
  const sentido = filtros.leer("sentido") || "asc";

  const fechaPedida = useEspaciado(fecha, ENTRE_PEDIDOS_MS);
  const textoPedido = useEspaciado(buscar, ENTRE_PEDIDOS_MS);
  const consulta = { fecha: fechaPedida, buscar: textoPedido, area, estado };

  const evolucion = usePedido("/evolucion");
  const areas = usePedido(conParametros("/areas", { fecha: fechaPedida }));
  const padron = usePedido(
    conParametros("/empleados", {
      ...consulta,
      orden,
      sentido,
      pagina: filtros.leer("pagina"),
    }),
  );

  useEffect(() => {
    document.title = "Padrón · Legajo";
  }, []);

  if (evolucion.error) {
    return (
      <ErrorDeCarga error={evolucion.error} alReintentar={evolucion.recargar} />
    );
  }
  if (!evolucion.datos) return <div className="tiempo tiempo-vacia" />;

  const { serie, hoy } = evolucion.datos;
  const enElPasado = Boolean(fecha) && fecha < hoy;
  const lista = padron.datos;

  const ordenar = (nuevo) =>
    filtros.cambiar({
      orden: nuevo,
      sentido: nuevo === orden && sentido === "asc" ? "desc" : "",
      pagina: "",
    });

  return (
    <>
      {serie.length > 0 && (
        <LineaDeTiempo
          serie={serie}
          hoy={hoy}
          fecha={fecha || hoy}
          alCambiar={(nueva) => setFecha(nueva === hoy ? "" : nueva)}
        />
      )}

      <div className="padron-cuerpo">
        <Areas
          areas={areas.datos ?? []}
          elegida={area}
          alElegir={(nueva) => filtros.cambiar({ area: nueva, pagina: "" })}
        />

        <section className="listado" aria-labelledby="titulo-padron">
          <div className="listado-titulo">
            <h2 id="titulo-padron">
              {enElPasado ? `Padrón al ${formatearDia(fecha)}` : "Padrón actual"}
            </h2>
            <a
              className="boton-texto"
              href={conParametros("/api/empleados/exportacion", consulta)}
            >
              Descargar CSV
            </a>
            {puedeEditar && !enElPasado && (
              <button
                type="button"
                className="boton"
                onClick={() => setCreando(true)}
              >
                Nueva persona
              </button>
            )}
          </div>

          <form
            className="filtros"
            role="search"
            onSubmit={(evento) => evento.preventDefault()}
          >
            <label>
              Buscar
              <input
                type="search"
                name="buscar"
                value={buscar}
                placeholder="Nombre, legajo, documento o correo"
                maxLength={80}
                onChange={(evento) => setBuscar(evento.target.value)}
              />
            </label>
            <label>
              Mostrar
              <select
                name="estado"
                value={estado}
                onChange={(evento) =>
                  filtros.cambiar({ estado: evento.target.value, pagina: "" })
                }
              >
                <option value="">Activos</option>
                <option value="baja">De baja</option>
                <option value="todos">Todos</option>
              </select>
            </label>
          </form>

          {padron.error && (
            <ErrorDeCarga error={padron.error} alReintentar={padron.recargar} />
          )}
          {lista && (
            <>
              <p className="resultado" role="status">
                {lista.total === 1 ? "1 persona" : `${lista.total} personas`}
                {area && ` en ${area}`}
                {enElPasado && ". Lo marcado cambió desde esa fecha."}
              </p>
              {lista.total > 0 ? (
                <TablaPadron
                  empleados={lista.empleados}
                  orden={orden}
                  sentido={sentido}
                  alOrdenar={ordenar}
                />
              ) : (
                <div className="vacio">
                  <p>Nadie coincide con esta búsqueda.</p>
                  <button
                    type="button"
                    className="boton-texto"
                    onClick={() => {
                      setBuscar("");
                      filtros.cambiar({
                        buscar: "",
                        area: "",
                        estado: "",
                        pagina: "",
                      });
                    }}
                  >
                    Quitar filtros
                  </button>
                </div>
              )}
              {lista.paginas > 1 && (
                <nav className="paginas" aria-label="Páginas del padrón">
                  <button
                    type="button"
                    className="boton-texto"
                    disabled={lista.pagina <= 1}
                    onClick={() =>
                      filtros.cambiar({ pagina: String(lista.pagina - 1) })
                    }
                  >
                    Anterior
                  </button>
                  <span className="cifras">
                    Página {lista.pagina} de {lista.paginas}
                  </span>
                  <button
                    type="button"
                    className="boton-texto"
                    disabled={lista.pagina >= lista.paginas}
                    onClick={() =>
                      filtros.cambiar({ pagina: String(lista.pagina + 1) })
                    }
                  >
                    Siguiente
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>

      {creando && (
        <NuevaPersona
          areas={areas.datos ?? []}
          alCerrar={() => setCreando(false)}
          alCrear={(persona) => {
            avisar(`${persona.nombre} ${persona.apellido} ya está en el padrón.`);
            navegar(`/personas/${persona.id}`);
          }}
        />
      )}
    </>
  );
}
