import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";

const MAX_BRAND_NAME_LENGTH = 80;

type ConsultorBrandSetupProps = {
  // Cuando el operador acepta, persistimos el brandName en el setup state.
  // El padre (App.tsx) lee `brandName` desde useWorkspaceSetup; cuando deje
  // de estar vacío, el modal desmonta y el bootstrap del consultor procede.
  // El submit resuelve a un valor truthy en éxito y a `null` cuando el
  // backend rechazó el cambio (sin throw); el modal muestra error en ese
  // caso para que el operador reintente sin recargar.
  onSubmit: (brandName: string) => Promise<unknown>;
};

// Modal bloqueante que captura la marca comercial del modo Consultor en el
// primer arranque. No se cierra con Escape ni click-outside porque sin
// brandName el orquestador no puede saludar correctamente. Solo se cierra
// cuando `setBrandName()` resuelve y el snapshot vuelve con el campo seteado.
export const ConsultorBrandSetup = ({ onSubmit }: ConsultorBrandSetupProps) => {
  const [value, setValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus al input al montar para que el operador pueda escribir
  // directamente sin click extra.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const trimmed = value.trim();
  const isValid = trimmed.length > 0 && trimmed.length <= MAX_BRAND_NAME_LENGTH;

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!isValid || isSubmitting) {
        return;
      }
      setIsSubmitting(true);
      setError(null);
      try {
        const result = await onSubmit(trimmed);
        if (!result) {
          // El hook reportó error (rechazo del backend) sin throw. Mostramos
          // un mensaje genérico para que el operador reintente.
          setError("No pudimos guardar el nombre. Intentá de nuevo.");
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "No pudimos guardar el nombre. Intentá de nuevo.";
        setError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, isValid, onSubmit, trimmed],
  );

  return (
    <aside
      className="consultor-brand-setup"
      // biome-ignore lint/a11y/useSemanticElements: el modal es bloqueante (no respeta Escape) y se monta como overlay encima del Canvas; <aside role="dialog"> mantiene la semántica accesible sin usar <dialog> nativo (top-layer)
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultor-brand-setup-title"
    >
      <div className="consultor-brand-setup__overlay" aria-hidden="true" />
      <form className="consultor-brand-setup__panel" onSubmit={handleSubmit} noValidate>
        <header className="consultor-brand-setup__header">
          <span className="consultor-brand-setup__kicker">Modo Consultor</span>
          <h2 id="consultor-brand-setup-title" className="consultor-brand-setup__title">
            Configurá tu consultoría
          </h2>
        </header>
        <p className="consultor-brand-setup__description">
          Este nombre va a aparecer en el saludo del agente y en la propuesta que se descarga al
          final.
        </p>
        <label className="consultor-brand-setup__field">
          <span className="consultor-brand-setup__label">Nombre de tu consultoría</span>
          <input
            ref={inputRef}
            className="consultor-brand-setup__input"
            type="text"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError(null);
            }}
            placeholder="ej. Acme Consulting"
            maxLength={MAX_BRAND_NAME_LENGTH}
            required
            disabled={isSubmitting}
            autoComplete="organization"
          />
        </label>
        {error ? (
          <p className="consultor-brand-setup__error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          className="consultor-brand-setup__cta"
          disabled={!isValid || isSubmitting}
        >
          {isSubmitting ? "Guardando…" : "Empezar"}
        </button>
      </form>
    </aside>
  );
};
