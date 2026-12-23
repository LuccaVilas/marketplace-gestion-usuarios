import { useEffect, useMemo, useRef, useState } from "react";
import { activosEn } from "../utiles/evolucion.js";
import {
  diasEntre,
  formatearDia,
  formatearMes,
  sumarDias,
} from "../utiles/fechas.js";

const ALTO = 150;
const DURACION_RECORRIDO_MS = 9000;

/** Primer día de cada trimestre dentro del rango, para rotular el eje. */
function trimestres(inicio, hoy) {
  const marcas = [];
  let [anio, mes] = inicio.split("-").map(Number);
  for (;;) {
    mes += 1;
    if (mes > 12) {
      mes = 1;
      anio += 1;
    }
    const dia = `${anio}-${String(mes).padStart(2, "0")}-01`;
    if (dia > hoy) return marcas;
    if (mes % 3 === 1) marcas.push(dia);
  }
}

/** Contorno escalonado de la serie, en días (x) y personas (y). */
function trazar(serie, inicio, total, maximo) {
  const y = (activos) => ALTO - (activos / maximo) * ALTO;
  const escalones = serie.map(
    ({ dia, activos }) => `H${diasEntre(inicio, dia)}V${y(activos)}`,
  );
  return `M0 ${ALTO}${escalones.join("")}H${total}`;
}

/**
 * Gráfico de personal activo que funciona como control de fecha. Debajo del
 * dibujo hay un <input type="range"> nativo, así que se arrastra con mouse o
 * dedo y también se maneja con el teclado.
 */
export default function LineaDeTiempo({ serie, hoy, fecha, alCambiar }) {
  const [recorriendo, setRecorriendo] = useState(false);
  const cuadro = useRef(0);

  const inicio = serie[0].dia;
  const total = Math.max(1, diasEntre(inicio, hoy));
  const posicion = Math.min(total, Math.max(0, diasEntre(inicio, fecha)));
  const activos = activosEn(serie, fecha);

  const { linea, marcas, maximo } = useMemo(() => {
    const tope = Math.max(...serie.map((punto) => punto.activos)) * 1.12;
    return {
      maximo: tope,
      linea: trazar(serie, inicio, total, tope),
      marcas: trimestres(inicio, hoy),
    };
  }, [serie, inicio, hoy, total]);

  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);

  function detener() {
    cancelAnimationFrame(cuadro.current);
    setRecorriendo(false);
  }

  function recorrer() {
    const desde = posicion === total ? 0 : posicion;
    const duracion = DURACION_RECORRIDO_MS * (1 - desde / total);
    let comienzo;

    const avanzar = (ahora) => {
      comienzo ??= ahora;
      const avance = Math.min(1, (ahora - comienzo) / duracion);
      alCambiar(
        sumarDias(inicio, Math.round(desde + (total - desde) * avance)),
      );
      if (avance < 1) cuadro.current = requestAnimationFrame(avanzar);
      else setRecorriendo(false);
    };

    setRecorriendo(true);
    cuadro.current = requestAnimationFrame(avanzar);
  }

  const porcentaje = (posicion / total) * 100;
  const altura = (1 - activos / maximo) * 100;
  const enHoy = posicion === total;

  return (
    <section className="tiempo" aria-label="Padrón en el tiempo">
      <div className="tiempo-titulo">
        <h1>
          <strong>{activos}</strong> personas activas
          <span>{enHoy ? "hoy" : `el ${formatearDia(fecha)}`}</span>
        </h1>
        <div className="tiempo-acciones">
          <button
            type="button"
            className="boton-claro"
            onClick={recorriendo ? detener : recorrer}
          >
            {recorriendo ? "Pausar" : "Recorrer la historia"}
          </button>
          {!enHoy && !recorriendo && (
            <button
              type="button"
              className="boton-claro"
              onClick={() => alCambiar(hoy)}
            >
              Volver a hoy
            </button>
          )}
        </div>
      </div>

      <div className="tiempo-grafico">
        <svg
          viewBox={`0 0 ${total} ${ALTO}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <clipPath id="hasta-la-fecha">
            <rect width={posicion} height={ALTO} />
          </clipPath>
          <path className="area-futura" d={`${linea}V${ALTO}Z`} />
          <path
            className="area-pasada"
            d={`${linea}V${ALTO}Z`}
            clipPath="url(#hasta-la-fecha)"
          />
        </svg>
        <div
          className="tiempo-cursor"
          style={{ left: `${porcentaje}%`, "--altura": `${altura}%` }}
          aria-hidden="true"
        />
        <input
          type="range"
          min={0}
          max={total}
          value={posicion}
          aria-label="Fecha del padrón"
          aria-valuetext={`${formatearDia(fecha)}, ${activos} personas activas`}
          onPointerDown={detener}
          onChange={(evento) => {
            detener();
            alCambiar(sumarDias(inicio, Number(evento.target.value)));
          }}
        />
      </div>

      <div className="tiempo-eje" aria-hidden="true">
        {marcas.map((dia) => (
          <span
            key={dia}
            style={{ left: `${(diasEntre(inicio, dia) / total) * 100}%` }}
          >
            {formatearMes(dia)} {dia.slice(0, 4)}
          </span>
        ))}
      </div>
    </section>
  );
}
