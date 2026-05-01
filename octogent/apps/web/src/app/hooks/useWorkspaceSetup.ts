import type { WorkspaceSetupSnapshot, WorkspaceSetupStepId } from "@octogent/core";
import { useCallback, useEffect, useState } from "react";

import { buildWorkspaceSetupStepUrl, buildWorkspaceSetupUrl } from "../../runtime/runtimeEndpoints";

// El backend extiende WorkspaceSetupSnapshot con `brandName` para el modo
// Consultor. No es parte del contrato de packages/core porque solo se consume
// acá; el resto de los apps que tipan esto como snapshot ignoran el extra.
export type WorkspaceSetupSnapshotWithBrand = WorkspaceSetupSnapshot & {
  brandName?: string;
};

type UseWorkspaceSetupResult = {
  workspaceSetup: WorkspaceSetupSnapshotWithBrand | null;
  isWorkspaceSetupLoading: boolean;
  workspaceSetupError: string | null;
  brandName: string | undefined;
  refreshWorkspaceSetup: () => Promise<WorkspaceSetupSnapshotWithBrand | null>;
  runWorkspaceSetupStep: (
    stepId: WorkspaceSetupStepId,
  ) => Promise<WorkspaceSetupSnapshotWithBrand | null>;
  setBrandName: (brandName: string) => Promise<WorkspaceSetupSnapshotWithBrand | null>;
};

const readErrorMessage = async (response: Response, fallback: string) => {
  try {
    const payload = (await response.json()) as { error?: unknown };
    return typeof payload.error === "string" ? payload.error : fallback;
  } catch {
    return fallback;
  }
};

export const useWorkspaceSetup = (): UseWorkspaceSetupResult => {
  const [workspaceSetup, setWorkspaceSetup] = useState<WorkspaceSetupSnapshotWithBrand | null>(
    null,
  );
  const [isWorkspaceSetupLoading, setIsWorkspaceSetupLoading] = useState(true);
  const [workspaceSetupError, setWorkspaceSetupError] = useState<string | null>(null);

  const refreshWorkspaceSetup = useCallback(async () => {
    try {
      setWorkspaceSetupError(null);
      const response = await fetch(buildWorkspaceSetupUrl(), {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Unable to load workspace setup."));
      }
      const payload = (await response.json()) as WorkspaceSetupSnapshotWithBrand;
      setWorkspaceSetup(payload);
      return payload;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load workspace setup.";
      setWorkspaceSetupError(message);
      return null;
    } finally {
      setIsWorkspaceSetupLoading(false);
    }
  }, []);

  const runWorkspaceSetupStep = useCallback(async (stepId: WorkspaceSetupStepId) => {
    try {
      setWorkspaceSetupError(null);
      const response = await fetch(buildWorkspaceSetupStepUrl(stepId), {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, `Unable to run ${stepId}.`));
      }
      const payload = (await response.json()) as WorkspaceSetupSnapshotWithBrand;
      setWorkspaceSetup(payload);
      return payload;
    } catch (error) {
      const message = error instanceof Error ? error.message : `Unable to run ${stepId}.`;
      setWorkspaceSetupError(message);
      return null;
    }
  }, []);

  const setBrandName = useCallback(async (brandName: string) => {
    try {
      setWorkspaceSetupError(null);
      const response = await fetch(buildWorkspaceSetupStepUrl("set-brand-name"), {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ brandName }),
      });
      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Unable to save brand name."));
      }
      const payload = (await response.json()) as WorkspaceSetupSnapshotWithBrand;
      setWorkspaceSetup(payload);
      return payload;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save brand name.";
      setWorkspaceSetupError(message);
      return null;
    }
  }, []);

  useEffect(() => {
    void refreshWorkspaceSetup();
  }, [refreshWorkspaceSetup]);

  return {
    workspaceSetup,
    isWorkspaceSetupLoading,
    workspaceSetupError,
    brandName: workspaceSetup?.brandName,
    refreshWorkspaceSetup,
    runWorkspaceSetupStep,
    setBrandName,
  };
};
