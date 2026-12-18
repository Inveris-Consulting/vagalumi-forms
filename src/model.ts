import templates from "./audita.json";
export const hour = 3600000,
  day = 24 * hour;
export type Question = (typeof templates)[number]["questions"][number];
export type Answers = Record<string, string>;
export type Form = (typeof templates)[number] & {
  start: number;
  end: number;
  answers: Answers;
  done?: boolean;
  targets: { name: string; answers: Answers; done: boolean }[];
  selected?: string;
};
export function seed(now: number): Form[] {
  return templates.map((t, i) => ({
    ...t,
    start: now - i * day,
    end: now + [3 * hour, 6 * day, 8 * day][i],
    answers: {},
    targets:
      t.role === "Lideranca"
        ? ["Bruno Lima", "Camila Rocha", "Diego Alves"].map((name) => ({
            name,
            answers: {},
            done: false,
          }))
        : [],
  }));
}
const zone = "America/Sao_Paulo";
const clock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone,
  dateStyle: "short",
  timeStyle: "short",
});
export const brt = (time: number) => clock.format(time);
export const deadline = (time: number) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: zone,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(time);
export const open = (f: Form, now: number) =>
  !f.done && f.start <= now && f.end > now;
export type Notice = {
  key: string;
  title: string;
  body: string;
  route: string;
};
export function reminders(forms: Form[], now: number): Notice[] {
  const pending = forms.filter((f) => open(f, now));
  const result: Notice[] = [];
  const [date, time] = brt(now).split(" ");
  if (time === "14:00" && pending.length)
    result.push({
      key: date,
      title: "Um minutinho para você 😊",
      body:
        pending.length === 1
          ? "Tem um formulário esperando sua resposta. Vamos lá?"
          : "Você tem " +
            pending.length +
            " formulários para responder. Vamos lá?",
      route: "formularios",
    });
  for (const f of pending) {
    const add = (key: string, title: string, body: string) =>
      result.push({
        key: [f.id, f.start, key].join("/"),
        title,
        body,
        route: "responder/" + f.id,
      });
    if (now - f.start < 60000)
      add(
        "novo",
        "Novo formulário disponível! 🚀",
        f.name + ". Reserve um momento para participar.",
      );
    for (const [duration, periods, label] of [
      [5 * day, "MQY", "5 dias"],
      [3 * day, "WMQY", "3 dias"],
      [2 * hour, "DWMQYU", "2 horas"],
    ] as const) {
      const at = f.end - duration;
      if (
        periods.includes(f.period) &&
        at >= f.start &&
        now >= at &&
        now - at < 60000
      )
        add(
          label,
          "Faltam " + label + "! ⏳",
          f.name + ". Sua participação faz a diferença 💜",
        );
    }
  }
  return result;
}
export const initial = () => ({
  forms: seed(Date.now()),
  leader: true,
  session: false,
  installHidden: false,
  noticeHidden: false,
  enabled: false,
  sent: [] as string[],
});
export const storageKey = "vagalumi.audita.v2";
export function load(): ReturnType<typeof initial> {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "null") ?? initial();
  } catch {
    return initial();
  }
}
