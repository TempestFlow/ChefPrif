// Klaidos pranešimas prisijungimo ir registracijos formose (ND2 A-R4).
import { AlertCircle } from "lucide-react";

interface AuthAlertProps {
  message: string | null;
}

export default function AuthAlert({ message }: AuthAlertProps) {
  if (!message) return null;

  return (
    <div
      className="flex items-start gap-2 rounded-lg border border-[var(--primary)]/25 bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]"
      role="alert"
    >
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}
