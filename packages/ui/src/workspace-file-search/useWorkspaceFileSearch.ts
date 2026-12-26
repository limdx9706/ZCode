import { useCallback, useEffect, useMemo, useState } from "react";
import type { WorkspaceFileEntry } from "@zcode/shared";
import { useWorkspaceServices } from "@/hooks/useWorkspaceServices.js";

const EMPTY: WorkspaceFileEntry[] = [];

// 文件索引由 Host 持有。手机仅接收当前工作区、当前关键词的有界结果。
export function useWorkspaceFileSearch({
  workspacePath,
  workspaceIdentity,
  workspaceRemoteSessionId,
  query,
  limit,
}: {
  workspacePath: string;
  workspaceIdentity?: string;
  workspaceRemoteSessionId?: string;
  query: string;
  limit?: number;
}) {
  const { fileService } = useWorkspaceServices(
    workspacePath,
    workspaceRemoteSessionId,
    workspaceIdentity,
  );
  const keyword = query.trim();
  const target = useMemo(
    () => ({ fileService, rootPath: workspacePath, workspaceIdentity, query: keyword, limit }),
    [fileService, workspacePath, workspaceIdentity, keyword, limit],
  );
  const [rescan, setRescan] = useState<{ target: typeof target }>();
  const refresh = useCallback(() => setRescan({ target }), [target]);
  const [result, setResult] = useState<{
    target: typeof target;
    rescan: typeof rescan;
    entries: WorkspaceFileEntry[];
    error: Error | null;
  }>();

  useEffect(() => {
    if (!target.query) return;
    let active = true;
    const timer = setTimeout(async () => {
      const { fileService: host, ...params } = target;
      try {
        const entries = await host.searchWorkspaceFiles({
          ...params,
          refresh: rescan?.target === target,
        });
        if (active) setResult({ target, rescan, entries, error: null });
      } catch (error) {
        if (active) {
          setResult({
            target,
            rescan,
            entries: EMPTY,
            error: error instanceof Error ? error : new Error(String(error)),
          });
        }
      }
    }, 160);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [target, rescan]);

  const current = result?.target === target && result.rescan === rescan ? result : null;
  return {
    entries: current?.entries ?? EMPTY,
    error: current?.error ?? null,
    loading: Boolean(keyword && !current),
    refresh,
  };
}
