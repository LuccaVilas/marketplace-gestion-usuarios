import { activosEn } from "../src/utiles/evolucion.js";
import {
  diaDeInstante,
  diasEntre,
  formatearDia,
  sumarDias,
} from "../src/utiles/fechas.js";
import { fusionar } from "../src/utiles/fusionar.js";

describe("fusionar", () => {
  const base = { puesto: "Operaria", email: "a@x.com" };

  test("combina cambios en campos distintos", () => {
    const propio = { ...base, puesto: "Jefa" };
    const actual = { ...base, email: "b@x.com" };
    expect(fusionar(base, propio, actual)).toEqual({
      valores: { puesto: "Jefa", email: "b@x.com" },
      conflictos: [],
    });
  });

  test("marca el conflicto si los dos cambiaron el mismo campo", () => {
    const propio = { ...base, puesto: "Jefa" };
    const actual = { ...base, puesto: "Gerenta" };
    expect(fusionar(base, propio, actual)).toEqual({
      valores: { puesto: "Jefa", email: "a@x.com" },
      conflictos: ["puesto"],
    });
  });

  test("no hay conflicto si los dos escribieron lo mismo", () => {
    const igual = { ...base, puesto: "Jefa" };
    expect(fusionar(base, igual, igual).conflictos).toEqual([]);
  });
});

describe("activosEn", () => {
  const serie = [
    { dia: "2026-01-10", activos: 3 },
    { dia: "2026-02-10", activos: 5 },
  ];

  test.each([
    ["2026-01-09", 0],
    ["2026-01-10", 3],
    ["2026-02-09", 3],
    ["2026-12-31", 5],
  ])("el %s hay %i", (dia, activos) => {
    expect(activosEn(serie, dia)).toBe(activos);
  });
});

test("las fechas no se corren por el huso horario", () => {
  expect(formatearDia("2026-03-01")).toBe("1 de marzo de 2026");
  expect(diaDeInstante("2026-03-02T01:00:00Z")).toBe("2026-03-01");
  expect(sumarDias("2024-02-28", 2)).toBe("2024-03-01");
  expect(diasEntre("2026-01-01", "2026-12-31")).toBe(364);
});
