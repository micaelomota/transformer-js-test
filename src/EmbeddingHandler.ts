import type { WorkerMessage } from "./types";

export class EmbeddingHandler {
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

  generate(text: string): void {
    if (!this.worker) return;
    this.setDisabled(true);
    this.setOutput("");
    this.worker.postMessage({
      task: "embedding",
      text: text,
    });
  }

  handleMessage(data: WorkerMessage): boolean {
    if (data.status === "embedding_complete" && Array.isArray(data.output)) {
      const embeddingArray = data.output;
      this.setOutput(JSON.stringify(embeddingArray, null, 2));
      this.setDisabled(false);
      return true;
    }
    return false;
  }
}
