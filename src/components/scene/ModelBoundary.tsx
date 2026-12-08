"use client";

import { Component, type ReactNode } from "react";
import { useGarage } from "@/state/store";

/**
 * A car whose GLB is missing (a local-only model that was never built on this
 * machine, a typo in a binding) must not take the page down: its row in the
 * lineup stays, without the car, and says so.
 */
export class ModelBoundary extends Component<{ slug: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[garage] could not load the model of ${this.props.slug}: ${message}`);
    useGarage.getState().settle(this.props.slug, "missing");
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
