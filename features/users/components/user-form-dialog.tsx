"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { UserRole } from "@/features/auth/types";
import { isApiError } from "@/lib/api/client";
import { isValidEmail, isValidPersonName } from "@/lib/validation/fields";
import type { StaffUser } from "../types";
import { usersService } from "../users.service";

interface UserFormDialogProps {
  onClose: () => void;
  onCreated: (user: StaffUser) => void;
  onUnauthorized: () => void;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
}

const ROLE_OPTIONS: {
  value: UserRole;
  label: string;
  hint: string;
}[] = [
  {
    value: "SELLER",
    label: "Vendedor",
    hint: "Pedidos, caja e inventario (lectura).",
  },
  {
    value: "ADMIN",
    label: "Administrador",
    hint: "Acceso completo al catálogo, stock y equipo.",
  },
];

export function UserFormDialog({
  onClose,
  onCreated,
  onUnauthorized,
}: UserFormDialogProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("SELLER");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.fullName = "Ingresa el nombre completo.";
    } else if (!isValidPersonName(trimmedName)) {
      errors.fullName = "Ingresa un nombre válido.";
    } else if (trimmedName.length > 120) {
      errors.fullName = "Máximo 120 caracteres.";
    }

    if (!trimmedEmail) {
      errors.email = "Ingresa el correo electrónico.";
    } else if (!isValidEmail(trimmedEmail)) {
      errors.email = "Revisa el formato del correo.";
    } else if (trimmedEmail.length > 150) {
      errors.email = "Máximo 150 caracteres.";
    }

    if (!password || !password.trim()) {
      errors.password = "Asigna una contraseña inicial.";
    } else if (password.length < 8) {
      errors.password = "Debe tener al menos 8 caracteres.";
    } else if (password.length > 128) {
      errors.password = "Máximo 128 caracteres.";
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    const errors = validate();
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await usersService.create({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
      onCreated(created);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          onUnauthorized();
          return;
        }
        if (error.status === 409) {
          setSubmitError("Ya existe una cuenta registrada con ese correo.");
        } else if (error.isForbidden) {
          setSubmitError("No tienes permiso para crear cuentas.");
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError("No pudimos crear la cuenta. Intenta nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-user-title"
    >
      <div
        className="fixed inset-0 bg-black/45"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 my-auto w-full max-w-md border border-border bg-surface p-6">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Nuevo miembro
            </p>
            <h2
              id="create-user-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-foreground"
            >
              Crear cuenta de equipo
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar ventana"
            className="rounded-sm p-1 text-muted-foreground transition hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          {submitError && (
            <div
              role="alert"
              className="rounded-sm border border-l-2 border-red-200 border-l-red-600 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-900 dark:border-red-900/50 dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-200"
            >
              {submitError}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="user-full-name"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Nombre completo
            </label>
            <input
              id="user-full-name"
              type="text"
              autoFocus
              autoComplete="off"
              maxLength={120}
              placeholder="Ej. María Pérez"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }
              }}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.fullName && (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="user-email"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Correo electrónico
            </label>
            <input
              id="user-email"
              type="email"
              autoComplete="off"
              inputMode="email"
              maxLength={150}
              placeholder="vendedor@kashio.pe"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              disabled={isSubmitting}
              className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
            />
            {fieldErrors.email && (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="user-password"
              className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
            >
              Contraseña inicial
            </label>
            <div className="relative">
              <input
                id="user-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                maxLength={128}
                placeholder="Mínimo 8 caracteres"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                }}
                disabled={isSubmitting}
                className="h-10 w-full rounded-sm border border-border-strong bg-surface px-3 pr-16 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
                className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-xs font-medium text-muted-foreground transition hover:text-foreground disabled:opacity-50"
              >
                {showPassword ? "Ocultar" : "Ver"}
              </button>
            </div>
            {fieldErrors.password ? (
              <p className="text-xs text-red-700 dark:text-red-400">
                {fieldErrors.password}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Comparte esta contraseña de forma segura con el nuevo integrante.
              </p>
            )}
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Rol
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ROLE_OPTIONS.map((option) => {
                const isSelected = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setRole(option.value)}
                    aria-pressed={isSelected}
                    className={`rounded-sm border px-3 py-2.5 text-left transition ${
                      isSelected
                        ? "border-foreground bg-foreground text-background"
                        : "border-border-strong bg-surface text-foreground hover:border-foreground"
                    }`}
                  >
                    <p className="text-xs font-medium">{option.label}</p>
                    <p
                      className={`mt-0.5 text-[11px] leading-snug ${
                        isSelected
                          ? "text-background/75"
                          : "text-muted-foreground"
                      }`}
                    >
                      {option.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 rounded-sm border border-border-strong bg-surface px-4 text-sm font-medium text-foreground transition hover:border-foreground disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-foreground px-5 text-sm font-medium text-background transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-background/30 border-t-background"
                />
              )}
              {isSubmitting ? "Creando..." : "Crear cuenta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
