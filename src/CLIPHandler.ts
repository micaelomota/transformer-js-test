import type { WorkerMessage } from "./types";

export class CLIPHandler {
  private worker: Worker | null;
  private setOutput: (output: string) => void;
  private setDisabled: (disabled: boolean) => void;

  constructor(
    worker: Worker | null,
    setOutput: (output: string) => void,
    setDisabled: (disabled: boolean) => void
  ) {
    this.worker = worker;
    this.setOutput = setOutput;
    this.setDisabled = setDisabled;
  }

  generate(texts: string[]): void {
    if (!this.worker) return;
    this.setDisabled(true);
    this.setOutput("");
    this.worker.postMessage({
      task: "clip_embedding",
      texts: texts,
    });
  }

  handleMessage(data: WorkerMessage): boolean {
    if (data.status === "clip_embedding_complete" && Array.isArray(data.output)) {
      const embeddingArray = data.output;
      const dims = data.dims || [];
      const outputText = `Dimensions: [${dims.join(", ")}]\n\nEmbeddings:\n${JSON.stringify(embeddingArray, null, 2)}`;
      this.setOutput(outputText);
      this.setDisabled(false);
      return true;
    }
    return false;
  }
}
