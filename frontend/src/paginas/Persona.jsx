import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as api from "../api.js";
import { useAvisar } from "../componentes/Avisos.jsx";
import Dialogo from "../componentes/Dialogo.jsx";
import EditarPersona from "../componentes/EditarPersona.jsx";
import ErrorDeCarga from "../componentes/ErrorDeCarga.jsx";
import Movimiento from "../componentes/Movimiento.jsx";
import { useSesion } from "../sesion.jsx";
import { usePedido } from "../usePedido.js";
import { ETIQUETAS } from "../utiles/campos.js";
import { diaDeInstante, formatearDia } from "../utiles/fechas.js";

const DATOS = ["legajo", "documento", "ingreso", "area", "email", "domicilio"];

const valoresAnteriores = (cambios) =>
  Object.fromEntries(
    Object.entries(cambios).map(([campo, { antes }]) => [campo, antes]),
  );

export default function Persona() {
  const { id } = useParams();
  const { puedeEditar } = useSesion();
  const avisar = useAvisar();
  const [dialogo, setDialogo] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const ficha = usePedido(`/empleados/${id}`);
  const historial = usePedido(`/empleados/${id}/movimientos`);
  const areas = usePedido("/areas");

  const persona = ficha.datos;
  const nombre = persona && `${persona.nombre} ${persona.apellido}`;

  useEffect(() => {
    document.title = `${nombre ?? "Ficha"} · Legajo`;
  }, [nombre]);

  const fallo = ficha.error ?? historial.error;
  if (fallo) {
    return (
      <ErrorDeCarga
        error={fallo}
        alReintentar={() => {
          ficha.recargar();
          historial.recargar();
        }}
      />
    );
  }
  if (!persona || !historial.datos) return null;

  const activa = persona.estado === "activo";

  async function actualizar(mensaje) {
    setDialogo(null);
    await Promise.all([ficha.recargar(), historial.recargar()]);
    avisar(mensaje);
  }

  async function ejecutar(operacion, mensaje) {
    setOcupado(true);
    try {
      await operacion();
      await actualizar(mensaje);
    } catch (error) {
      // Si otra cuenta se adelantó, se muestra su versión antes de reintentar.
      await actualizar(error.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <article className="persona">
      <header className="persona-cabecera">
        <Link to="/" className="volver">
          Volver al padrón
        </Link>
        <h1>{nombre}</h1>
        <p>
          {persona.puesto}
          {!activa && <span className="etiqueta">De baja</span>}
        </p>
        {puedeEditar && (
          <div className="persona-acciones">
            {activa ? (
              <>
                <button
                  type="button"
                  className="boton-claro"
                  onClick={() => setDialogo("editar")}
                >
                  Editar datos
                </button>
                <button
                  type="button"
                  className="boton-claro"
                  onClick={() => setDialogo("baja")}
                >
                  Dar de baja
                </button>
              </>
            ) : (
              <button
                type="button"
                className="boton-claro"
                disabled={ocupado}
                onClick={() =>
                  ejecutar(
                    () => api.reingresar(persona),
                    `${nombre} volvió al padrón.`,
                  )
                }
              >
                Registrar reingreso
              </button>
            )}
          </div>
        )}
      </header>

      <div className="persona-cuerpo">
        <section aria-labelledby="titulo-datos">
          <h2 id="titulo-datos">Datos</h2>
          <dl className="datos">
            {DATOS.map((campo) => (
              <div key={campo}>
                <dt>{ETIQUETAS[campo]}</dt>
                <dd>
                  {campo === "ingreso"
                    ? formatearDia(persona.ingreso)
                    : persona[campo]}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="titulo-historial">
          <h2 id="titulo-historial">Historial</h2>
          <ol className="movimientos">
            {historial.datos.map((movimiento) => (
              <Movimiento key={movimiento.id} movimiento={movimiento}>
                <p className="movimiento-acciones">
                  <Link to={`/?fecha=${diaDeInstante(movimiento.fecha)}`}>
                    Ver el padrón ese día
                  </Link>
                  {puedeEditar && activa && movimiento.tipo === "edicion" && (
                    <button
                      type="button"
                      className="boton-texto"
                      disabled={ocupado}
                      onClick={() =>
                        ejecutar(
                          () =>
                            api.editar(
                              persona,
                              valoresAnteriores(movimiento.cambios),
                            ),
                          "Recuperaste los datos anteriores.",
                        )
                      }
                    >
                      Volver a lo anterior
                    </button>
                  )}
                </p>
              </Movimiento>
            ))}
          </ol>
        </section>
      </div>

      {dialogo === "editar" && (
        <EditarPersona
          persona={persona}
          areas={areas.datos ?? []}
          alCerrar={() => {
            setDialogo(null);
            ficha.recargar();
            historial.recargar();
          }}
          alGuardar={() => actualizar("Los cambios quedaron guardados.")}
        />
      )}
      {dialogo === "baja" && (
        <Dialogo
          titulo={`¿Dar de baja a ${nombre}?`}
          alCerrar={() => setDialogo(null)}
        >
          <p>
            Deja de figurar en el padrón actual. Sus datos y su historial se
            conservan, y podés registrar su reingreso cuando quieras.
          </p>
          <footer>
            <button
              type="button"
              className="boton"
              disabled={ocupado}
              onClick={() =>
                ejecutar(
                  () => api.darDeBaja(persona),
                  `Registraste la baja de ${nombre}.`,
                )
              }
            >
              Dar de baja
            </button>
          </footer>
        </Dialogo>
      )}
    </article>
  );
}
