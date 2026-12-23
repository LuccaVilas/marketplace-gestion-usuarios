import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EditarPersona from "../src/componentes/EditarPersona.jsx";

const persona = {
  id: 7,
  version: 1,
  nombre: "Juana",
  apellido: "Pérez",
  email: "juana@x.com",
  domicilio: "Calle 1",
  area: "Logística",
  puesto: "Operaria",
};

const responder = (status, cuerpo) =>
  new Response(JSON.stringify(cuerpo), { status });

const choque = (cambios) =>
  responder(412, {
    codigo: "version_vieja",
    autor: "Leo Gómez",
    actual: { ...persona, ...cambios, version: 2 },
  });

const pedidoNumero = (n) => {
  const [, { headers, body }] = fetch.mock.calls[n - 1];
  return { version: headers["If-Match"], datos: JSON.parse(body) };
};

let alGuardar;
let usuario;

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  alGuardar = vi.fn();
  usuario = userEvent.setup();
  render(
    <EditarPersona
      persona={persona}
      areas={[{ area: "Logística" }, { area: "Comercial" }]}
      alGuardar={alGuardar}
      alCerrar={() => {}}
    />,
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const escribirPuesto = async (texto) => {
  const puesto = screen.getByLabelText("Puesto");
  await usuario.clear(puesto);
  await usuario.type(puesto, texto);
};
const guardar = () =>
  usuario.click(screen.getByRole("button", { name: "Guardar cambios" }));

test("envía solo lo que cambió, con la versión que se estaba viendo", async () => {
  fetch.mockResolvedValueOnce(responder(200, { ...persona, version: 2 }));
  await escribirPuesto("Jefa");
  await guardar();

  expect(pedidoNumero(1)).toEqual({
    version: '"1"',
    datos: { puesto: "Jefa" },
  });
  expect(alGuardar).toHaveBeenCalledOnce();
});

test("si otra persona tocó el mismo dato, pide elegir y reintenta", async () => {
  fetch
    .mockResolvedValueOnce(choque({ puesto: "Gerenta" }))
    .mockResolvedValueOnce(responder(200, { ...persona, version: 3 }));
  await escribirPuesto("Jefa");
  await guardar();

  expect((await screen.findByRole("alert")).textContent).toContain("Leo Gómez");
  expect(alGuardar).not.toHaveBeenCalled();

  expect(screen.getByLabelText(/Lo que escribiste/).checked).toBe(true);
  await guardar();
  expect(pedidoNumero(2)).toEqual({
    version: '"2"',
    datos: { puesto: "Jefa" },
  });
  expect(alGuardar).toHaveBeenCalledOnce();
});

test("si tocaron datos distintos, combina las dos ediciones", async () => {
  fetch
    .mockResolvedValueOnce(choque({ email: "nueva@x.com" }))
    .mockResolvedValueOnce(responder(200, { ...persona, version: 3 }));
  await escribirPuesto("Jefa");
  await guardar();

  await screen.findByRole("alert");
  expect(screen.getByLabelText("Correo").value).toBe("nueva@x.com");
  await guardar();
  expect(pedidoNumero(2).datos).toEqual({ puesto: "Jefa" });
});
