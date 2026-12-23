import { useId } from "react";
import { ETIQUETAS } from "../utiles/campos.js";

/** Campo con su etiqueta y su error, enlazados para lectores de pantalla. */
export default function Campo({
  nombre,
  etiqueta = ETIQUETAS[nombre],
  error,
  ayuda,
  opciones,
  ...atributos
}) {
  const id = useId();
  const idNota = `${id}-nota`;
  const nota = error ?? ayuda;
  const comunes = {
    id,
    name: nombre,
    required: true,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": nota ? idNota : undefined,
    ...atributos,
  };

  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {opciones ? (
        <select {...comunes}>
          <option value="" disabled>
            Elegí una opción
          </option>
          {opciones.map((opcion) => (
            <option key={opcion}>{opcion}</option>
          ))}
        </select>
      ) : (
        <input type="text" {...comunes} />
      )}
      {nota && (
        <p id={idNota} className={error ? "campo-error" : "campo-ayuda"}>
          {nota}
        </p>
      )}
    </div>
  );
}
