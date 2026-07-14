import {
  LoaderCircle,
} from "lucide-react";

interface LoadingSpinnerProps {
  label?: string;
}

export function LoadingSpinner({
  label = "Loading…",
}: LoadingSpinnerProps) {
  return (
    <div className="flex items-center justify-center gap-3 text-sm text-slate-300">
      <LoaderCircle className="size-5 animate-spin text-violet-300" />

      <span>{label}</span>
    </div>
  );
}