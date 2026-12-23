/** Personas por área; cada barra también filtra la tabla. */
export default function Areas({ areas, elegida, alElegir }) {
  const maximo = Math.max(1, ...areas.map(({ activos }) => activos));

  return (
    <section className="areas" aria-labelledby="titulo-areas">
      <h2 id="titulo-areas">Áreas</h2>
      <ul>
        {areas.map(({ area, activos }) => (
          <li key={area}>
            <button
              type="button"
              aria-pressed={area === elegida}
              onClick={() => alElegir(area === elegida ? "" : area)}
            >
              <span>{area}</span>
              <strong>{activos}</strong>
              <i style={{ transform: `scaleX(${activos / maximo})` }} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
