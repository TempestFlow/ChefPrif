// Formos pateikimo mygtukas su įkėlimo būsena (ND2 A-R4).
interface SubmitButtonProps {
  isLoading: boolean;
  label: string;
  loadingLabel: string;
}

export default function SubmitButton({ isLoading, label, loadingLabel }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={isLoading}
      className={`w-full rounded-lg px-5 py-2.5 text-sm font-semibold transition-all ${
        isLoading
          ? "cursor-not-allowed bg-[var(--border)] text-[var(--ink-muted)]"
          : "bg-[var(--primary)] text-white shadow-[0_4px_14px_rgba(198,107,61,0.25)] hover:bg-[var(--primary-hover)] active:translate-y-px"
      }`}
    >
      {isLoading ? loadingLabel : label}
    </button>
  );
}
