import { Link } from "react-router-dom";

export default function NoEncontrada() {
  return (
    <div className="vacio">
      <h1>Esta página no existe</h1>
      <Link to="/">Ir al padrón</Link>
    </div>
  );
}
