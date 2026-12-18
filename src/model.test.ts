import { it, expect } from "vitest";
import { seed, reminders, day, hour } from "./model";
const now = Date.parse("2026-12-18T17:00:00Z");
it("agrupa pendências às 14h de Brasília", () => {
  const forms = seed(now - day / 24);
  expect(
    reminders(forms, now).filter((n) => n.route === "formularios"),
  ).toHaveLength(1);
  expect(reminders(forms, now + 60000)).toHaveLength(0);
});
it("respeita frequência, prazo e conclusão", () => {
  for (const [i, offset, count] of [
    [0, 3 * day, 0],
    [1, 5 * day, 1],
    [1, 3 * day, 1],
    [2, 5 * day, 1],
    [2, 3 * day, 1],
    [0, 2 * hour, 1],
  ]) {
    const f = { ...seed(now - day)[i], end: now + offset };
    expect(
      reminders([f], now).filter((n) => n.route !== "formularios"),
    ).toHaveLength(count);
    expect(reminders([{ ...f, done: true }], now)).toHaveLength(0);
  }
});
it("ignora ciclos futuros e vencidos e identifica novos ciclos", () => {
  const f = seed(now)[0];
  expect(reminders([f], now - 1)).toHaveLength(0);
  expect(reminders([f], f.end)).toHaveLength(0);
  expect(reminders([f], now).some((n) => n.key.endsWith("/novo"))).toBe(true);
});
