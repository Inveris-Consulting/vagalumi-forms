import { Answer } from "./Answer";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Download,
  Heart,
  Home,
  LogOut,
  MessageCircle,
  Settings,
  Target,
  X,
  CalendarDays,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import {
  load,
  initial,
  storageKey,
  open,
  deadline,
  reminders,
  hour,
  day,
  seed,
  type Notice,
  type Form,
} from "./model";

type Prompt = Event & { prompt: () => Promise<void> };
const installed = () =>
  matchMedia("(display-mode: standalone)").matches ||
  !!(navigator as Navigator & { standalone?: boolean }).standalone;
const ios =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const permission = () =>
  "Notification" in window && "serviceWorker" in navigator
    ? Notification.permission
    : "unsupported";
const go = (path: string) => (location.hash = path);
const logo = <img className="brand" src="/marca.png" alt="Vaga Lumi" />;
const samples = seed(0);
const examples = [0, 1, 2, 3, 4].map((i) => {
  const now = Date.parse("2026-01-02T17:00:00Z");
  const f = samples[[0, 0, 1, 2, 0][i]];
  const test = {
    ...f,
    start: i === 0 ? now : now - day,
    end: now + [hour, 4 * hour, 3 * day, 5 * day, 2 * hour][i],
  };
  return reminders([test], now)[i === 1 ? 0 : 1];
});
async function show(n: Notice) {
  const reg = await navigator.serviceWorker?.getRegistration();
  if (!reg?.active || permission() !== "granted") return false;
  try {
    await reg.showNotification(n.title, {
      body: n.body,
      icon: "/icon-192.png",
      badge: "/notification-badge.png",
      tag: n.key,
      data: { route: n.route },
    });
    return true;
  } catch {
    return false;
  }
}

function App() {
  const [data, set] = useState(load);
  const [route, routeTo] = useState(location.hash.slice(1) || "inicio");
  const [now, tick] = useState(Date.now);
  const [prompt, offer] = useState<Prompt>();
  const [standalone, mark] = useState(installed);
  const [perm, refresh] = useState(permission);
  const [message, say] = useState("");
  const [problem, fail] = useState(false);
  const [example, choose] = useState(0);
  const update = (patch: Partial<typeof data>) =>
    set((prev) => ({ ...prev, ...patch }));
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      fail(false);
    } catch {
      fail(true);
    }
  }, [data]);
  useEffect(() => {
    const change = () => {
      routeTo(location.hash.slice(1) || "inicio");
      window.scrollTo(0, 0);
      say("");
    };
    window.onhashchange = change;
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      offer(e as Prompt);
    });
    window.addEventListener("appinstalled", () => {
      mark(true);
      update({ installHidden: true });
    });
    navigator.serviceWorker?.addEventListener("message", (e) => {
      if (e.data?.route) go(e.data.route);
    });
    const sync = () => {
      tick(Date.now());
      refresh(permission());
    };
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    const timer = setInterval(sync, 15000);
    return () => clearInterval(timer);
  }, []);
  const accessible = data.forms.filter(
    (f) => data.leader || f.role !== "Lideranca",
  );
  const profile = (
    <label>
      Perfil de demonstração
      <select
        aria-label="Perfil de demonstração"
        value={data.leader ? "leader" : "team"}
        onChange={(e) => update({ leader: e.target.value === "leader" })}
      >
        <option value="leader">Liderança</option>
        <option value="team">Equipe</option>
      </select>
    </label>
  );
  const active = data.enabled && perm === "granted";
  useEffect(() => {
    if (!active || !data.session || document.hidden) return;
    const due = reminders(accessible, now).filter(
      (n) => !data.sent.includes(n.key),
    );
    if (!due.length) return;
    update({ sent: [...data.sent, ...due.map((n) => n.key)] });
    for (const n of due)
      void show(n).then((ok) => {
        if (!ok) say(n.title + " " + n.body);
      });
  }, [now, active, data]);
  const pending = accessible
    .filter((f) => open(f, now))
    .sort((a, b) => a.end - b.end);
  const badgeCount = data.session ? pending.length : 0;
  useEffect(() => {
    if (!navigator.setAppBadge || !navigator.clearAppBadge) return;
    const sync = () => {
      const request = badgeCount
        ? navigator.setAppBadge(badgeCount)
        : navigator.clearAppBadge();
      // A plataforma pode bloquear o contador mesmo expondo a API.
      void request.catch(() => {});
    };
    sync();
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, [badgeCount, perm]);
  const form = pending.find((f) => route === "responder/" + f.id);
  const install = async () => {
    if (prompt) {
      await prompt.prompt();
      offer(undefined);
    } else
      say(
        ios
          ? "No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Abra pelo novo ícone."
          : "Abra o menu do navegador e procure Instalar aplicativo ou Adicionar à tela inicial. Se não aparecer, tente pelo Chrome em HTTPS.",
      );
  };
  const enable = async () => {
    if (ios && !standalone)
      return say(
        "Instale o Vaga Lumi e abra pelo ícone da Tela de Início para ativar os avisos.",
      );
    if (perm === "unsupported")
      return say(
        "Os avisos do sistema estão indisponíveis neste navegador. Use uma conexão HTTPS e um navegador compatível.",
      );
    if (perm === "denied")
      return say(
        "Libere as notificações nas configurações do navegador ou do aplicativo no seu dispositivo.",
      );
    try {
      const next = await Notification.requestPermission();
      refresh(next);
      update({ enabled: next === "granted" });
      say(
        next === "granted"
          ? "Avisos ativados enquanto o app estiver aberto."
          : "Permissão não concedida. Você pode tentar novamente em Ajustes.",
      );
    } catch {
      say("Não foi possível ativar as notificações neste dispositivo.");
    }
  };
  const save = (f: Form) =>
    update({ forms: data.forms.map((item) => (item.id === f.id ? f : item)) });
  const back = (to: string, label: string) => (
    <button className="back" onClick={() => go(to)}>
      <ChevronLeft />
      {label}
    </button>
  );
  function card(f: Form) {
    const Icon =
      f.id === "emocoes"
        ? Heart
        : f.id === "ninebox"
          ? CalendarDays
          : MessageCircle;
    return (
      <button
        key={f.id}
        className="card row item"
        onClick={() => go("responder/" + f.id)}
      >
        <span className={"icon " + f.id}>
          <Icon />
        </span>
        <span className="grow">
          <strong>{f.name}</strong>
          <small className={f.end - now <= day ? "urgent" : ""}>
            <Clock3 size={14} />
            {deadline(f.end)}
          </small>
          {f.targets.length ? (
            <small>
              {f.targets.filter((t) => t.done).length} de {f.targets.length}{" "}
              avaliações concluídas
            </small>
          ) : (
            Object.keys(f.answers).length > 0 && <small>Em andamento</small>
          )}
        </span>
        <ChevronRight />
      </button>
    );
  }
  function banner(isInstall: boolean) {
    return (
      <aside className="row banner">
        <span className="icon">{isInstall ? <Download /> : <Bell />}</span>
        <div className="grow">
          <strong>
            {isInstall
              ? "Vaga Lumi na tela inicial"
              : "Lembretes de formulários"}
          </strong>
          <p>
            {isInstall
              ? "Abra o app com um toque."
              : "Receba avisos com o app aberto."}
          </p>
          <button className="link" onClick={isInstall ? install : enable}>
            {isInstall ? "Instalar aplicativo" : "Ativar notificações"}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
        <button
          aria-label="Fechar aviso"
          className="close"
          onClick={() =>
            update(isInstall ? { installHidden: true } : { noticeHidden: true })
          }
        >
          <X size={18} />
        </button>
      </aside>
    );
  }
  const toast = message && (
    <div className="toast row" role="status">
      <span className="grow">{message}</span>
      <button
        className="close"
        aria-label="Fechar mensagem"
        onClick={() => say("")}
      >
        <X />
      </button>
    </div>
  );
  const warning = problem && (
    <p role="alert">
      O navegador não conseguiu salvar as alterações. Mantenha esta página
      aberta.
    </p>
  );
  if (!data.session)
    return (
      <main className="login">
        <div className="sky">
          {logo}
          <div className="orbit">
            <img src="/icon-192.png" alt="" />
          </div>
        </div>
        <section>
          <h1>
            Boas-vindas! <span>✨</span>
          </h1>
          <p>
            Entre para responder aos seus formulários e acompanhar seu
            desenvolvimento.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update({ session: true });
              if (!route.startsWith("responder/")) go("inicio");
            }}
          >
            <label>
              E-mail de demonstração
              <input readOnly value="ana@example.com" />
            </label>
            {profile}
            <button className="primary">
              Entrar na demonstração <ArrowRight />
            </button>
          </form>
          <small>Dados fictícios salvos apenas neste dispositivo.</small>
          {warning}
        </section>
      </main>
    );
  const empty = (
    <section className="card empty">
      <Check />
      <h2>Tudo em dia! 😊</h2>
      <p>Você não tem formulários pendentes.</p>
    </section>
  );
  let page: React.ReactNode;
  if (route === "formularios")
    page = (
      <>
        <h1>Formulários</h1>
        <p>
          {pending.length} {pending.length === 1 ? "pendente" : "pendentes"} •
          Horário de Brasília
        </p>
        {pending.length ? pending.map(card) : empty}
      </>
    );
  else if (route === "pdi")
    page = (
      <>
        {back("inicio", "Início")}
        <h1>Meu PDI</h1>
        <p>Plano de Desenvolvimento Individual · Somente leitura</p>
        <section className="card">
          <h2>Comunicação e colaboração</h2>
          <p>
            Compartilhar ideias com clareza e ouvir diferentes perspectivas nas
            reuniões.
          </p>
          <progress value={1} max={3} />
          <small>1 de 3 ações concluídas</small>
        </section>
        <h2>Minhas ações</h2>
        {[
          "Concluir o curso de escuta ativa",
          "Conduzir uma reunião de equipe",
          "Pedir feedback à liderança",
        ].map((label, i) => (
          <div className="card" key={label}>
            <strong>{label}</strong>
            <small>
              {i === 0
                ? "Concluída"
                : (i === 1 ? "Em andamento" : "Planejada") +
                  " · até " +
                  deadline(data.forms[0].start + i * 14 * day)}
            </small>
          </div>
        ))}
      </>
    );
  else if (route === "ajustes")
    page = (
      <>
        <h1>Ajustes</h1>
        <section className="card">{profile}</section>
        <section className="card row">
          <b className="avatar">AS</b>
          <div>
            Ana Silva<small>ana@example.com</small>
          </div>
        </section>
        <section className="card">
          <h2>Aplicativo</h2>
          {!standalone ? (
            <button className="link" onClick={install}>
              <Download /> Instalar aplicativo
            </button>
          ) : (
            <p>Aplicativo instalado</p>
          )}
          <p>
            Notificações{" "}
            {active
              ? "ativadas"
              : perm === "denied"
                ? "bloqueadas"
                : "desativadas"}
            . Os lembretes funcionam com o app aberto.
          </p>
          <button
            className="link"
            onClick={
              active
                ? () => update({ enabled: false, noticeHidden: true })
                : enable
            }
          >
            <Bell />
            {active ? "Desativar lembretes" : "Ativar notificações"}
          </button>
        </section>
        <section className="card">
          <h2>Testar um aviso</h2>
          <select
            aria-label="Tipo de aviso"
            value={example}
            onChange={(e) => choose(+e.target.value)}
          >
            {[
              "Novo ciclo",
              "Lembrete das 14h",
              "Faltam 3 dias",
              "Faltam 5 dias",
              "Faltam 2 horas",
            ].map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
          <strong>{examples[example].title}</strong>
          <p>{examples[example].body}</p>
          <button
            className="link"
            onClick={async () => {
              const n = examples[example];
              if (
                !active ||
                !(await show({ ...n, key: "teste", route: "formularios" }))
              )
                say("Prévia no app • " + n.title + " " + n.body);
              else say("Aviso de teste enviado ao dispositivo.");
            }}
          >
            Testar agora
          </button>
        </section>
        <button
          className="link"
          onClick={() => {
            if (
              confirm(
                "Apagar respostas e preferências de demonstração e reiniciar os prazos?",
              )
            ) {
              set({ ...initial(), session: true });
              tick(Date.now());
              go("inicio");
            }
          }}
        >
          Restaurar demonstração
        </button>
        <button
          className="link"
          onClick={() => {
            update({ session: false });
            go("inicio");
          }}
        >
          <LogOut />
          Sair
        </button>
      </>
    );
  else if (route.startsWith("responder/"))
    page = (
      <>
        {back("formularios", "Formulários")}
        {form ? (
          <>
            <h1>{form.name}</h1>
            <p>Até {deadline(form.end)} (Brasília)</p>
            <Answer
              key={form.id}
              form={form}
              save={save}
              finish={() => go("concluido")}
            />
          </>
        ) : (
          <p>
            Formulário indisponível para este perfil, concluído ou fora do
            prazo.
          </p>
        )}
      </>
    );
  else if (route === "concluido")
    page = (
      <section className="card empty">
        <Check />
        <h1>Obrigada por participar! 💜</h1>
        <p>Respostas salvas na demonstração.</p>
        <button className="primary" onClick={() => go("formularios")}>
          Ver formulários
        </button>
      </section>
    );
  else
    page = (
      <>
        <h1>Olá, Ana! 👋</h1>
        <p>Confira seus formulários e acompanhe seu progresso.</p>
        {pending.length ? (
          <section className="hero">
            <div className="row">
              <span className="pill">
                <Clock3 size={15} /> Próximo prazo
              </span>
              <span>
                {pending.length} pendente{pending.length === 1 ? "" : "s"}
              </span>
            </div>
            <h2>{pending[0].name}</h2>
            <p>Até {deadline(pending[0].end)} (Brasília)</p>
            <button onClick={() => go("responder/" + pending[0].id)}>
              {Object.keys(pending[0].answers).length
                ? "Continuar"
                : "Responder agora"}{" "}
              <ArrowRight size={19} />
            </button>
          </section>
        ) : (
          empty
        )}
        {pending.length > 1 && (
          <>
            <div className="row heading">
              <h2>Outros formulários</h2>
              <button className="link" onClick={() => go("formularios")}>
                Ver todos
              </button>
            </div>
            {pending.slice(1, 3).map(card)}
          </>
        )}
        <button className="card item row" onClick={() => go("pdi")}>
          <span className="icon">
            <Target />
          </span>
          <span className="grow">
            <strong>Meu PDI</strong>
            <small>1 de 3 ações concluídas</small>
            <progress value={1} max={3} />
          </span>
          <ChevronRight />
        </button>
        {!standalone && !data.installHidden && banner(true)}
        {!active &&
          !data.noticeHidden &&
          perm === "default" &&
          (!ios || standalone) &&
          banner(false)}
      </>
    );
  return (
    <div className="shell">
      <header className="row">
        {logo}
        <div className="client">
          <img src="/audita.webp" alt="Audita Contábil" />
          <span>
            Audita Contábil<small>{data.leader ? "Liderança" : "Equipe"}</small>
          </span>
        </div>
        <button
          aria-label="Abrir ajustes"
          className="avatar"
          onClick={() => go("ajustes")}
        >
          AS
        </button>
      </header>
      <main>
        {warning}
        {page}
      </main>
      {toast}
      <nav>
        {(
          [
            ["inicio", "Início", Home],
            ["formularios", "Formulários", ClipboardList],
            ["ajustes", "Ajustes", Settings],
          ] as const
        ).map(([path, label, Icon]) => (
          <button
            key={path}
            aria-current={
              route === path ||
              (path === "formularios" && route.startsWith("responder/"))
                ? "page"
                : undefined
            }
            onClick={() => go(path)}
          >
            <Icon size={22} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
