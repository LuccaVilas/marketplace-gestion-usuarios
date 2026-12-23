import { useState } from "react";
import { editar } from "../api.js";
import {
  CAMPOS_EDITABLES,
  elegir,
  ETIQUETAS,
  soloCambios,
} from "../utiles/campos.js";
import { fusionar } from "../utiles/fusionar.js";
import Campo from "./Campo.jsx";
import Dialogo from "./Dialogo.jsx";

/** Elección entre los dos valores de un campo que cambiaron a la vez. */
function Conflicto({ campo, propio, ajeno, autor, valor, alElegir }) {
  const opciones = [
    { texto: "Lo que escribiste", valor: propio },
    { texto: `Lo que guardó ${autor}`, valor: ajeno },
  ];
  return (
    <fieldset className="conflicto">
      <legend>{ETIQUETAS[campo]}</legend>
      {opciones.map((opcion) => (
        <label key={opcion.texto}>
          <input
            type="radio"
            name={`conflicto-${campo}`}
            checked={valor === opcion.valor}
            onChange={() => alElegir(campo, opcion.valor)}
          />
          <span>
            <small>{opcion.texto}</small>
            {opcion.valor}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export default function EditarPersona({ persona, areas, alGuardar, alCerrar }) {
  // `base` es la versión sobre la que se edita; cambia si alguien se adelanta.
  const [base, setBase] = useState(persona);
  const [valores, setValores] = useState(() =>
    elegir(persona, CAMPOS_EDITABLES),
  );
  const [choque, setChoque] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cambios = soloCambios(base, valores);
  const hayCambios = Object.keys(cambios).length > 0;

  const cambiar = (campo, valor) =>
    setValores((previos) => ({ ...previos, [campo]: valor }));

  function resolverChoque({ actual, autor }) {
    const fusion = fusionar(base, valores, actual);
    setChoque({
      autor,
      actual,
      propios: valores,
      conflictos: fusion.conflictos,
    });
    setValores(fusion.valores);
    setBase(actual);
  }

  async function enviar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      alGuardar(await editar(base, cambios));
    } catch (fallo) {
      if (fallo.codigo === "version_vieja") resolverChoque(fallo.datos);
      else setError(fallo);
      setEnviando(false);
    }
  }

  const campo = (nombre, atributos) =>
    !choque?.conflictos.includes(nombre) && (
      <Campo
        nombre={nombre}
        value={valores[nombre]}
        error={error?.datos.campos?.[nombre]}
        onChange={(evento) => cambiar(nombre, evento.target.value)}
        {...atributos}
      />
    );

  return (
    <Dialogo
      titulo={`Editar a ${persona.nombre} ${persona.apellido}`}
      alCerrar={alCerrar}
    >
      <form className="formulario" onSubmit={enviar}>
        {choque && (
          <div className="choque" role="alert">
            <h3>{choque.autor} guardó cambios mientras editabas</h3>
            <p>
              {choque.conflictos.length > 0
                ? "Los dos modificaron lo mismo. Elegí con qué valor quedarte."
                : "No tocaron los mismos datos: ya combinamos las dos ediciones. Revisá y guardá."}
            </p>
          </div>
        )}
        {choque?.conflictos.map((nombre) => (
          <Conflicto
            key={nombre}
            campo={nombre}
            propio={choque.propios[nombre]}
            ajeno={choque.actual[nombre]}
            autor={choque.autor}
            valor={valores[nombre]}
            alElegir={cambiar}
          />
        ))}
        <div className="grilla">
          {campo("area", { opciones: areas.map(({ area }) => area) })}
          {campo("puesto")}
          {campo("email", { type: "email" })}
          {campo("domicilio")}
        </div>
        {error && (
          <p className="error" role="alert">
            {error.message}
          </p>
        )}
        <footer>
          <button
            type="submit"
            className="boton"
            disabled={enviando || (!hayCambios && !choque)}
          >
            {enviando ? "Guardando…" : "Guardar cambios"}
          </button>
        </footer>
      </form>
    </Dialogo>
  );
}
