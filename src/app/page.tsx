"use client";

import { FormEvent, useMemo, useState } from "react";
import { ContactFields, GenerationOutput } from "@/lib/cv-types";
import { generateWithRules } from "@/lib/rules-engine";

const initialContact: ContactFields = {
  name: "",
  email: "",
  phone: "",
  linkedin: "",
  city: ""
};

export default function HomePage() {
  const [rawCv, setRawCv] = useState("");
  const [contact, setContact] = useState<ContactFields>(initialContact);
  const [mode, setMode] = useState<"rules" | "ai">("rules");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [output, setOutput] = useState<GenerationOutput | null>(null);

  const summaryCount = output?.shortSummary.length ?? 0;
  const summaryLabel = useMemo(() => `${summaryCount}/200`, [summaryCount]);

  const onGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!rawCv.trim()) {
      setError("Pega tu CV antes de generar.");
      return;
    }

    if (mode === "rules") {
      setOutput(generateWithRules(rawCv, contact));
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("/api/generate-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawCv, contact })
      });
      const data = (await response.json()) as Partial<GenerationOutput> & { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Error al generar con IA");
      }

      const base = generateWithRules(rawCv, contact);
      setOutput({
        ...base,
        harvardText: data.harvardText || base.harvardText,
        shortSummary: data.shortSummary || base.shortSummary,
        linkedInAbout: data.linkedInAbout || base.linkedInAbout
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
  };

  return (
    <main className="mx-auto max-w-6xl p-6 md:p-10">
      <section className="no-print mb-8">
        <h1 className="text-4xl font-semibold">Harvard CV Compressor</h1>
        <p className="mt-2 max-w-3xl text-lg text-zinc-700">
          Convierte un CV largo en versión Harvard de 1 página, resumen de 200 caracteres, sección About para LinkedIn y PDF descargable.
        </p>
        <p className="mt-4 text-sm text-zinc-600">
          Cómo funciona: pega tu CV, completa datos faltantes, selecciona modo Reglas o IA, genera y descarga tu versión final.
        </p>
      </section>

      <form onSubmit={onGenerate} className="no-print grid gap-6 rounded-lg border border-zinc-300 bg-white p-5 shadow-sm">
        <div>
          <label className="mb-2 block font-semibold">CV (texto plano)</label>
          <textarea
            value={rawCv}
            onChange={(e) => setRawCv(e.target.value)}
            rows={12}
            className="w-full rounded border border-zinc-400 p-3"
            placeholder="Pega aquí tu CV completo..."
          />
        </div>

        <div className="grid gap-3 md:grid-cols-5">
          {Object.entries(contact).map(([key, value]) => (
            <label key={key} className="text-sm">
              <span className="mb-1 block capitalize">{key}</span>
              <input
                value={value}
                onChange={(e) => setContact((prev) => ({ ...prev, [key]: e.target.value }))}
                className="w-full rounded border border-zinc-400 p-2"
              />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={mode === "rules"} onChange={() => setMode("rules")} />
            Modo Reglas (determinístico)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={mode === "ai"} onChange={() => setMode("ai")} />
            Modo IA (OpenAI)
          </label>
          <button type="submit" className="rounded bg-black px-4 py-2 text-white disabled:opacity-60" disabled={loading}>
            {loading ? "Generando..." : "Generar"}
          </button>
        </div>

        {mode === "ai" && (
          <p className="text-sm text-zinc-600">Privacidad: el texto se envía solo para generar la salida y no se guarda en base de datos en este MVP.</p>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>

      {output && (
        <section className="mt-8 grid gap-5">
          <div className="no-print grid gap-3 rounded-lg border border-zinc-300 bg-white p-4">
            <h2 className="text-xl font-semibold">Outputs</h2>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <h3 className="font-semibold">Resumen (200 caracteres)</h3>
                <span className="text-sm text-zinc-600">{summaryLabel}</span>
              </div>
              <p className="rounded border border-zinc-200 p-2 text-sm">{output.shortSummary}</p>
              <button onClick={() => copyText(output.shortSummary)} className="mt-2 rounded border px-3 py-1 text-sm">
                Copiar 200 caracteres
              </button>
            </div>
            <div>
              <h3 className="font-semibold">LinkedIn About</h3>
              <p className="rounded border border-zinc-200 p-2 text-sm whitespace-pre-wrap">{output.linkedInAbout}</p>
              <button onClick={() => copyText(output.linkedInAbout)} className="mt-2 rounded border px-3 py-1 text-sm">
                Copiar LinkedIn About
              </button>
            </div>
            <button onClick={() => window.print()} className="w-fit rounded bg-black px-4 py-2 text-white">
              Descargar PDF (Harvard)
            </button>
          </div>

          <article className="print-cv print-page rounded border border-zinc-400 bg-white p-10 shadow">
            <pre className="whitespace-pre-wrap text-[14px] leading-[1.35]">{output.harvardText}</pre>
          </article>
        </section>
      )}

      <section className="no-print mt-10 grid gap-3 rounded-lg border border-zinc-300 bg-white p-5 text-sm text-zinc-700">
        <h2 className="text-lg font-semibold text-zinc-900">Ejemplo de uso</h2>
        <p>
          Entrada: CV extenso con múltiples roles y párrafos. Salida: formato Harvard de 1 página, bullets orientados a impacto, resumen corto para formularios y About listo para LinkedIn.
        </p>
      </section>
    </main>
  );
}
