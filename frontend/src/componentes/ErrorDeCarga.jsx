export default function ErrorDeCarga({ error, alReintentar }) {
  return (
    <div className="vacio" role="alert">
      <p>{error.message}</p>
      <button type="button" className="boton" onClick={alReintentar}>
        Reintentar
      </button>
    </div>
  );
}
