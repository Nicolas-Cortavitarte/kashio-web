"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isApiError } from "@/lib/api/client";
import { isValidEmail } from "@/lib/validation/fields";
import { authService } from "../auth.service";
import { useAuth } from "../auth-provider";
import { getSafeRedirectPath } from "../utils/safe-redirect";

interface FormErrors {
  email?: string;
  password?: string;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, ensureSessionChecked, setAuthenticatedUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nextPath = getSafeRedirectPath(searchParams.get("next"));

  useEffect(() => {
    void ensureSessionChecked();
  }, [ensureSessionChecked]);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(nextPath);
    }
  }, [status, router, nextPath]);

  function validate(): FormErrors {
    const errors: FormErrors = {};
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      errors.email = "Ingresa tu correo.";
    } else if (!isValidEmail(normalizedEmail)) {
      errors.email = "Revisa el formato del correo.";
    }

    if (!password) {
      errors.password = "Ingresa tu contraseña.";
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

    if (errors.email || errors.password) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authService.login({
        email: email.trim(),
        password,
      });
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setFieldErrors({});
      setSubmitError(null);
      setAuthenticatedUser(response.user);
      router.replace(nextPath);
    } catch (error) {
      if (isApiError(error)) {
        if (error.isUnauthorized) {
          setSubmitError("El correo o la contraseña no coinciden.");
        } else if (error.isRateLimited) {
          setSubmitError(
            "Varios intentos seguidos. Espera un minuto y prueba de nuevo."
          );
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError("No pudimos iniciar sesión. Intenta nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const isRedirecting = status === "authenticated";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5"
      aria-busy={isSubmitting || isRedirecting}
    >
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
          htmlFor="login-email"
          className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
        >
          Correo
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          maxLength={150}
          placeholder="nombre@kashio.pe"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
          disabled={isSubmitting || isRedirecting}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
          className="h-11 w-full rounded-sm border border-border-strong bg-surface px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:cursor-not-allowed disabled:opacity-60"
        />
        {fieldErrors.email && (
          <p
            id="login-email-error"
            className="text-xs text-red-700 dark:text-red-400"
          >
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-password"
          className="block text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
        >
          Contraseña
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            maxLength={128}
            placeholder="••••••••"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            disabled={isSubmitting || isRedirecting}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "login-password-error" : undefined
            }
            className="h-11 w-full rounded-sm border border-border-strong bg-surface px-3.5 pr-20 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={isSubmitting || isRedirecting}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm px-2 py-1 text-xs font-medium text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground disabled:opacity-50"
          >
            {showPassword ? "Ocultar" : "Ver"}
          </button>
        </div>
        {fieldErrors.password && (
          <p
            id="login-password-error"
            className="text-xs text-red-700 dark:text-red-400"
          >
            {fieldErrors.password}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting || isRedirecting}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-foreground px-4 text-sm font-medium text-background transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {(isSubmitting || isRedirecting) && (
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-background/30 border-t-background"
          />
        )}
        {isRedirecting
          ? "Entrando..."
          : isSubmitting
            ? "Verificando..."
            : "Entrar"}
      </button>
    </form>
  );
}
