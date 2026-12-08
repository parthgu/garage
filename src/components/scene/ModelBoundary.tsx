"use client";

import { Component, type ReactNode } from "react";
import { useGarage } from "@/state/store";

/**
 * A car whose GLB is missing (a local-only model that was never built on this
 * machine, a typo in a binding) must not take the page down: the stage and the
 * UI stay up and the loader says the model is unavailable.
 */
export class ModelBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[garage] could not load the car model: ${message}`);
    useGarage.setState({ modelError: message });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
