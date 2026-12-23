import { ETIQUETAS } from "../utiles/campos.js";
import { formatearInstante } from "../utiles/fechas.js";

const TITULOS = {
  alta: "Alta",
  edicion: "Edición",
  baja: "Baja",
  reingreso: "Reingreso",
};

/** Un cambio del historial, con el antes y el después de cada dato editado. */
export default function Movimiento({ movimiento, persona, children }) {
  const { tipo, cambios, autor, fecha } = movimiento;
  const campos = tipo === "edicion" ? Object.entries(cambios) : [];

  return (
    <li className="movimiento" data-tipo={tipo}>
      <div className="movimiento-quien">
        <h3>
          {TITULOS[tipo]}
          {persona && <> de {persona}</>}
        </h3>
        <p className="tenue">
          <time dateTime={fecha}>{formatearInstante(fecha)}</time>, por {autor}
        </p>
        {children}
      </div>
      {campos.length > 0 && (
        <dl>
          {campos.map(([campo, { antes, despues }]) => (
            <div key={campo}>
              <dt>{ETIQUETAS[campo]}</dt>
              <dd>
                <del>
                  <span className="oculto">Antes: </span>
                  {antes}
                </del>
                <ins>
                  <span className="oculto">Después: </span>
                  {despues}
                </ins>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}
