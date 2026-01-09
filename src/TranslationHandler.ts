import type { WorkerMessage } from "./types";

export class TranslationHandler {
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

  translate(text: string, srcLang: string, tgtLang: string): void {
    if (!this.worker) return;
    this.setDisabled(true);
    this.worker.postMessage({
      task: "translation",
      text: text,
      src_lang: srcLang,
      tgt_lang: tgtLang,
    });
  }

  handleMessage(data: WorkerMessage): boolean {
    if (data.status === "update" && typeof data.output === "string") {
      this.setOutput(data.output);
      return true;
    }
    if (data.status === "complete" && Array.isArray(data.output)) {
      const outputArray = data.output as Array<{ generated_text: string }>;
      if (outputArray[0]?.generated_text) {
        this.setOutput(outputArray[0].generated_text);
        this.setDisabled(false);
        return true;
      }
    }
    return false;
  }
}
