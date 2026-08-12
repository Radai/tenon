import { createContext, useContext } from "react";

export interface PickedFile {
  name: string;
  data: Uint8Array;
}

export interface PlatformCapabilities {
  openUrl(url: string): void;
  pickFile(options: { accept?: string }): Promise<PickedFile | null>;
  saveFile(data: string | Blob, defaultName: string): Promise<void>;
  fetchCorsless(url: string, init?: RequestInit): Promise<Response>;
  readBinaryFile?(path: string): Promise<Uint8Array>;
  onFileDrop?(callback: (files: PickedFile[]) => void): () => void;
}

const PlatformContext = createContext<PlatformCapabilities | null>(null);

export const PlatformProvider = PlatformContext.Provider;

export function usePlatform(): PlatformCapabilities {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error("usePlatform must be used within PlatformProvider");
  return ctx;
}
