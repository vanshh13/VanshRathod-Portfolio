import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";

interface FieldProps {
  label: string;
  description?: string;
  error?: string;
}

type TextInputProps = FieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
    id?: string;
    trailingAction?: ReactNode;
  };

type TextAreaProps = FieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & { id?: string };

const controlClassName =
  "w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/25";

function FieldMessages({
  id,
  description,
  error,
}: {
  id: string;
  description?: string;
  error?: string;
}) {
  return (
    <>
      {description ? (
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
}

export function TextInput({
  id: suppliedId,
  label,
  description,
  error,
  className = "",
  required,
  trailingAction,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const describedBy = [
    description ? `${id}-description` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required ? <span className="text-brand"> *</span> : null}
      </label>
      {trailingAction ? (
        <div className="relative">
          <input
            {...props}
            id={id}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy || undefined}
            className={`${controlClassName} pr-12 ${className}`}
          />
          <div className="absolute inset-y-0 right-1 flex items-center">
            {trailingAction}
          </div>
        </div>
      ) : (
        <input
          {...props}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`${controlClassName} ${className}`}
        />
      )}
      <FieldMessages id={id} description={description} error={error} />
    </div>
  );
}

export function TextArea({
  id: suppliedId,
  label,
  description,
  error,
  className = "",
  required,
  rows = 5,
  ...props
}: TextAreaProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const describedBy = [
    description ? `${id}-description` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required ? <span className="text-brand"> *</span> : null}
      </label>
      <textarea
        {...props}
        id={id}
        required={required}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`${controlClassName} min-h-32 resize-y ${className}`}
      />
      <FieldMessages id={id} description={description} error={error} />
    </div>
  );
}

export function FormStatus({
  message,
  variant = "success",
}: {
  message: string;
  variant?: "success" | "error";
}) {
  return (
    <p
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
      className={
        variant === "error"
          ? "text-sm text-destructive"
          : "text-sm text-brand"
      }
    >
      {message}
    </p>
  );
}
