"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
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
    return { error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("Violin model loading error:", error, errorInfo);
  }

  public componentDidUpdate(
    previousProps: CompanionModelErrorBoundaryProps,
  ): void {
    if (
      previousProps.resetKey !== this.props.resetKey &&
      this.state.error
    ) {
      this.setState({ error: null });
    }
  }

  public render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <Html center>
        <div className="w-[min(84vw,390px)] rounded-3xl border border-rose-300/20 bg-slate-950/95 p-6 text-center text-white shadow-2xl backdrop-blur-2xl">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-500/15 text-xl">
            !
          </div>

          <h2 className="mt-4 text-base font-bold">
            Violin could not be displayed
          </h2>

          <p className="mt-2 text-xs leading-6 text-slate-400">
            Confirm that this file exists and is a valid VRM model:
          </p>

          <code className="mt-3 block rounded-xl bg-black/30 px-3 py-2 text-xs text-violet-200">
            public/models/violin-premium.vrm
          </code>

          <p className="mt-3 break-words text-[11px] leading-5 text-rose-200">
            {this.state.error.message}
          </p>
        </div>
      </Html>
    );
  }
}
