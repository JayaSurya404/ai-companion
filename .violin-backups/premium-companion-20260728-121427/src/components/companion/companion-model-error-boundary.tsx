"use client";

import {
  Component,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { Html } from "@react-three/drei";

interface CompanionModelErrorBoundaryProps {
  children: ReactNode;
  resetKey: string;
}

interface CompanionModelErrorBoundaryState {
  error: Error | null;
}

export class CompanionModelErrorBoundary extends Component<
  CompanionModelErrorBoundaryProps,
  CompanionModelErrorBoundaryState
> {
  public state: CompanionModelErrorBoundaryState = {
    error: null,
  };

  public static getDerivedStateFromError(
    error: Error,
  ): CompanionModelErrorBoundaryState {
    return {
      error,
    };
  }

  public componentDidCatch(
    error: Error,
    errorInfo: ErrorInfo,
  ): void {
    console.error(
      "Violin model loading error:",
      error,
      errorInfo,
    );
  }

  public componentDidUpdate(
    previousProps: CompanionModelErrorBoundaryProps,
  ): void {
    if (
      previousProps.resetKey !== this.props.resetKey &&
      this.state.error
    ) {
      this.setState({
        error: null,
      });
    }
  }

  public render() {
    if (this.state.error) {
      return (
        <Html center>
          <div className="w-[min(82vw,360px)] rounded-3xl border border-red-400/25 bg-slate-950/95 p-5 text-center text-white shadow-2xl backdrop-blur-2xl">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-red-500/15 text-2xl">
              ⚠️
            </div>

            <h2 className="mt-4 text-base font-bold">
              Violin model could not load
            </h2>

            <p className="mt-2 text-xs leading-6 text-slate-400">
              Confirm that the model exists inside:
            </p>

            <code className="mt-3 block rounded-xl bg-black/30 px-3 py-2 text-xs text-violet-200">
              public/models/violin.vrm
            </code>

            <p className="mt-3 break-words text-[11px] leading-5 text-red-200">
              {this.state.error.message}
            </p>
          </div>
        </Html>
      );
    }

    return this.props.children;
  }
}