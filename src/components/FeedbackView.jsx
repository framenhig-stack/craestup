import { useEffect, useState } from "react";
import { track } from "../utils/analytics.js";

const categories = [
  "Falta un curso",
  "Error en la app",
  "Idea o mejora",
];

const feedbackCategoryMap = {
  "Falta un curso": "missing_course",
  "Error en la app": "app_error",
  "Idea o mejora": "improvement",
};

const controlStyle = "mt-1 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600";
const buttonStyle = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2";

export default function FeedbackView({ onBack }) {
  const [category, setCategory] = useState(categories[0]);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [messageTouched, setMessageTouched] = useState(false);
  const [status, setStatus] = useState("idle");
  const [formError, setFormError] = useState("");
  const messageError = messageTouched && message.trim().length < 10;
  const endpoint = import.meta.env.VITE_FEEDBACK_ENDPOINT?.trim();

  useEffect(() => {
    track("feedback_opened");
  }, []);

  function updateMessage(value) {
    setMessage(value);
    if (status === "error") {
      setStatus("idle");
      setFormError("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessageTouched(true);
    setFormError("");

    if (message.trim().length < 10) {
      setStatus("idle");
      return;
    }

    if (!endpoint) {
      setStatus("error");
      setFormError("El envío de comentarios todavía no está configurado. Inténtalo más tarde.");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          category,
          message: message.trim(),
          contact: contact.trim(),
          app: "CraestUp",
        }),
      });

      if (response.type === "opaque" || response.ok) {
        const mappedCategory = feedbackCategoryMap[category];
        if (mappedCategory) track("feedback_submitted", { category: mappedCategory });
        setStatus("success");
        setMessage("");
        setContact("");
        setMessageTouched(false);
      } else {
        setStatus("idle");
      }
    } catch {
      setStatus("error");
      setFormError("No se pudo enviar el comentario. Revisa tu conexión e inténtalo nuevamente.");
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <section aria-labelledby="feedback-title" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 id="feedback-title" className="text-xl font-semibold text-slate-900">Comentarios y sugerencias</h2>
        <p className="mt-1 text-sm text-slate-600">
          Ayúdanos a mejorar CraestUp. No incluyas notas ni información académica personal.
        </p>

        <form className="mt-5 space-y-5" onSubmit={handleSubmit}>
          <fieldset>
            <legend className="text-sm font-medium text-slate-700">¿Sobre qué quieres comentar?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories.map(option => {
                const selected = category === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCategory(option)}
                    className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="feedback-message" className="block text-sm font-medium text-slate-700">
              Tu comentario
            </label>
            <textarea
              id="feedback-message"
              value={message}
              onChange={event => updateMessage(event.target.value)}
              onBlur={() => setMessageTouched(true)}
              rows={5}
              minLength={10}
              required
              aria-invalid={messageError}
              aria-describedby={messageError ? "feedback-message-error" : "feedback-message-hint"}
              placeholder="Cuéntanos qué ocurrió o qué te gustaría mejorar…"
              className={`${controlStyle} min-h-32 resize-y`}
            />
            {messageError ? (
              <p id="feedback-message-error" role="alert" className="mt-1 text-sm text-rose-800">
                Escribe al menos 10 caracteres.
              </p>
            ) : (
              <p id="feedback-message-hint" className="mt-1 text-xs text-slate-600">
                Mínimo 10 caracteres. No se adjuntan cursos, notas ni historial.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="feedback-contact" className="block text-sm font-medium text-slate-700">
              Contacto (opcional)
            </label>
            <input
              id="feedback-contact"
              type="email"
              autoComplete="email"
              value={contact}
              onChange={event => setContact(event.target.value)}
              placeholder="tu-correo@ejemplo.com"
              className={controlStyle}
            />
            <p className="mt-1 text-xs text-slate-600">Déjalo vacío si no necesitas una respuesta.</p>
          </div>

          {status === "error" && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {formError}
            </p>
          )}
          {status === "success" && (
            <p role="status" className="rounded-lg border border-sky-200 bg-sky-100 p-3 text-sm text-sky-800">
              Gracias. Recibimos tu comentario.
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={onBack}
              className={`${buttonStyle} border border-slate-400 bg-white text-slate-700 hover:bg-slate-50`}
            >
              ← Volver a la calculadora
            </button>
            <button
              type="submit"
              disabled={status === "sending"}
              className={`${buttonStyle} bg-indigo-600 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-md motion-reduce:transform-none disabled:translate-y-0 disabled:cursor-wait disabled:bg-slate-300 disabled:text-slate-700`}
            >
              {status === "sending" ? "Enviando…" : "Enviar comentario"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
