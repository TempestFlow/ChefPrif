// Formos laukas su etikete prisijungimo ir registracijos puslapiams (ND2 A-R4).
const fieldClass =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder-[var(--ink-muted)]/70 transition-colors focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25";

interface FormFieldProps {
  id: string;
  label: string;
  type: "email" | "password";
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export default function FormField({
  id,
  label,
  type,
  autoComplete,
  value,
  onChange,
  placeholder,
}: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-[var(--ink)]">
        {label}
      </label>
      <input
        id={id}
        type={type}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={fieldClass}
        placeholder={placeholder}
      />
    </div>
  );
}
