import { FormEvent, useEffect, useId, useState } from "react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  inputLabel?: string;
  defaultValue?: string;
  onCancel: () => void;
  onConfirm: (value?: string) => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  inputLabel,
  defaultValue = "",
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const inputId = useId();
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    if (open) setValue(defaultValue);
  }, [defaultValue, open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  function submit(event: FormEvent) {
    event.preventDefault();
    onConfirm(inputLabel ? value.trim() : undefined);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="presentation" onClick={onCancel}>
      <form
        className="card w-full max-w-md p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <h2 id={titleId} className="font-display text-xl font-semibold">{title}</h2>
        <p id={descriptionId} className="mt-2 text-sm leading-6 text-muted">{description}</p>
        {inputLabel ? (
          <div className="mt-4">
            <label className="label" htmlFor={inputId}>{inputLabel}</label>
            <input id={inputId} className="input" value={value} onChange={(event) => setValue(event.target.value)} autoFocus required />
          </div>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onCancel}>{cancelLabel}</button>
          <button type="submit" className={danger ? "btn bg-danger text-white hover:bg-[#931c14]" : "btn-primary"} autoFocus={!inputLabel}>{confirmLabel}</button>
        </div>
      </form>
    </div>
  );
}
