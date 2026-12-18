import { useState } from "react";
import { Check } from "lucide-react";
import { open, type Form, type Answers } from "./model";
import {
  getVisibleFormAssignmentQuestions,
  getMissingRequiredQuestionIds,
  prepareVisibleFormAssignmentAnswers,
  updateFormAnswer,
  updateMultipleChoiceAnswer,
} from "./rules";

export function Answer({
  form,
  save,
  finish,
}: {
  form: Form;
  save: (f: Form) => void;
  finish: () => void;
}) {
  const [error, setError] = useState("");
  const leadership = form.role === "Lideranca";
  const target = form.targets.find((t) => t.name === form.selected && !t.done);
  const answers = target?.answers ?? form.answers;
  const visible = getVisibleFormAssignmentQuestions(form.questions, answers);
  function write(values: Answers, done = false) {
    if (!open(form, Date.now()) || (leadership && !target)) return;
    setError("");
    if (target) {
      const targets = form.targets.map((t) =>
        t === target ? { ...t, answers: values, done } : t,
      );
      save({
        ...form,
        targets,
        selected: done ? undefined : form.selected,
        done: targets.every((t) => t.done),
      });
    } else save({ ...form, answers: values, done });
  }
  const change = (id: string, value: string) =>
    write(updateFormAnswer(form.questions, answers, id, value));
  return (
    <>
      {form.anonymous && (
        <p className="info">
          Formulário anônimo · Nesta demonstração, as respostas ficam neste
          dispositivo.
        </p>
      )}
      {leadership && (
        <section className="card">
          <label>
            Quem você vai avaliar?
            <select
              value={target?.name || ""}
              onChange={(e) => {
                setError("");
                save({ ...form, selected: e.target.value });
              }}
            >
              <option value="">Selecione uma pessoa</option>
              {form.targets.map((t) => (
                <option key={t.name} disabled={t.done} value={t.name}>
                  {t.name}
                  {t.done ? " · Avaliação concluída" : ""}
                </option>
              ))}
            </select>
          </label>
          <small>
            {form.targets.filter((t) => t.done).length} de {form.targets.length}{" "}
            avaliações concluídas · Equipe de demonstração
          </small>
        </section>
      )}
      {(!leadership || target) && (
        <form
          key={target?.name || form.id}
          onSubmit={(event) => {
            event.preventDefault();
            if (!open(form, Date.now()))
              return setError("O prazo deste formulário terminou.");
            const missing = getMissingRequiredQuestionIds(visible, answers);
            if (missing.length) {
              setError("Preencha as perguntas obrigatórias antes de enviar.");
              document.getElementById(missing[0])?.focus();
              return;
            }
            write(
              prepareVisibleFormAssignmentAnswers(form.questions, answers),
              true,
            );
            finish();
          }}
        >
          {visible.map((q, i) => (
            <div key={q.id}>
              {q.section && visible[i - 1]?.section !== q.section && (
                <h2 className="sectionTitle">{q.section}</h2>
              )}
              <section
                id={q.id}
                tabIndex={-1}
                className="card question"
                role="group"
                aria-labelledby={"label" + q.id}
              >
                <h3 id={"label" + q.id}>
                  {q.questionText}
                  {q.required && <span aria-label="obrigatória"> *</span>}
                </h3>
                {q.description && form.id === "ninebox" ? (
                  <details>
                    <summary>Critérios de avaliação</summary>
                    <p>{q.description}</p>
                  </details>
                ) : (
                  q.description &&
                  form.id !== "emocoes" && <p>{q.description}</p>
                )}
                {q.multiple && (
                  <small>Você pode selecionar mais de uma opção.</small>
                )}
                {q.type === "text" ? (
                  <textarea
                    required={q.required}
                    aria-label={q.questionText}
                    value={answers[q.id] || ""}
                    onChange={(e) => change(q.id, e.target.value)}
                    placeholder="Digite sua resposta…"
                  />
                ) : (
                  <div className={form.id === "enps" ? "scores" : "choices"}>
                    {q.options.map((o) => {
                      const value = String(o.value);
                      return (
                        <label className="option" key={value}>
                          <input
                            type={q.multiple ? "checkbox" : "radio"}
                            name={q.id}
                            required={!q.multiple && q.required}
                            checked={(answers[q.id] || "")
                              .split(",")
                              .includes(value)}
                            onChange={(e) =>
                              change(
                                q.id,
                                q.multiple
                                  ? updateMultipleChoiceAnswer(
                                      answers[q.id],
                                      value,
                                      e.target.checked,
                                    )
                                  : value,
                              )
                            }
                          />
                          {o.label}
                        </label>
                      );
                    })}
                  </div>
                )}
                {leadership && (
                  <label className="comment">
                    Comentário / Justificativa (opcional)
                    <textarea
                      value={answers[q.id + "_comment"] || ""}
                      onChange={(e) =>
                        change(q.id + "_comment", e.target.value)
                      }
                      placeholder="Adicione um comentário…"
                    />
                  </label>
                )}
              </section>
            </div>
          ))}
          {error && <p role="alert">{error}</p>}
          <button className="primary">
            Enviar respostas <Check />
          </button>
          <p>
            * Resposta obrigatória. O rascunho fica salvo neste dispositivo.
          </p>
        </form>
      )}
    </>
  );
}
