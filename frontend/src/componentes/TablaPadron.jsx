import { Link } from "react-router-dom";
import { formatearDia } from "../utiles/fechas.js";

const COLUMNAS = [
  { orden: "apellido", titulo: "Persona" },
  { orden: "legajo", titulo: "Legajo" },
  { orden: "area", titulo: "Área y puesto" },
  { titulo: "Contacto" },
  { orden: "ingreso", titulo: "Ingreso" },
];

/** Un dato del pasado, con su valor actual al lado si desde entonces cambió. */
function Dato({ persona, campo }) {
  const hoy = persona.hoy?.[campo];
  if (!hoy) return persona[campo];
  return (
    <>
      <mark>{persona[campo]}</mark>
      <small className="hoy">Hoy: {hoy}</small>
    </>
  );
}

function Fila({ persona }) {
  const deBajaHoy = persona.hoy?.estado === "baja";
  return (
    <tr>
      <th scope="row">
        <Link to={`/personas/${persona.id}`}>
          {persona.apellido}, {persona.nombre}
        </Link>
        {persona.estado === "baja" && <span className="etiqueta">De baja</span>}
        {deBajaHoy && <small className="hoy">Hoy: de baja</small>}
      </th>
      <td data-titulo="Legajo" className="cifras">
        {persona.legajo}
      </td>
      <td data-titulo="Área y puesto">
        <span className="linea">
          <Dato persona={persona} campo="puesto" />
        </span>
        <span className="linea tenue">
          <Dato persona={persona} campo="area" />
        </span>
      </td>
      <td data-titulo="Contacto">
        <span className="linea">
          <Dato persona={persona} campo="email" />
        </span>
        <span className="linea tenue">
          <Dato persona={persona} campo="domicilio" />
        </span>
      </td>
      <td data-titulo="Ingreso" className="cifras">
        {formatearDia(persona.ingreso)}
      </td>
    </tr>
  );
}

export default function TablaPadron({ empleados, orden, sentido, alOrdenar }) {
  return (
    <table className="padron">
      <caption className="oculto">
        Personal. Los encabezados con botón cambian el orden.
      </caption>
      <thead>
        <tr>
          {COLUMNAS.map((columna) => {
            const activa = columna.orden === orden;
            const sentidoAria = sentido === "desc" ? "descending" : "ascending";
            return (
              <th
                key={columna.titulo}
                scope="col"
                aria-sort={activa ? sentidoAria : undefined}
              >
                {columna.orden ? (
                  <button type="button" onClick={() => alOrdenar(columna.orden)}>
                    {columna.titulo}
                  </button>
                ) : (
                  columna.titulo
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {empleados.map((persona) => (
          <Fila key={persona.id} persona={persona} />
        ))}
      </tbody>
    </table>
  );
}
