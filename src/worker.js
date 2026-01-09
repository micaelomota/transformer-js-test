import { pipeline, TextStreamer, AutoTokenizer, CLIPTextModelWithProjection } from "@huggingface/transformers";

class MyTranslationPipeline {
  static task = "text2text-generation";
  static model = "Xenova/LaMini-Flan-T5-783M";
  static instance = null;

  static async getInstance(progress_callback = null) {
    if (this.instance === null) {
      this.instance = pipeline(this.task, this.model, { progress_callback });
    }

    return this.instance;
  }
}

class MyCLIPPipeline {
  static model = "Xenova/clip-vit-base-patch16";
  static tokenizerInstance = null;
  static modelInstance = null;

  static async getInstance(progress_callback = null) {
    if (this.tokenizerInstance === null || this.modelInstance === null) {
      this.tokenizerInstance = await AutoTokenizer.from_pretrained(this.model, { progress_callback });
      this.modelInstance = await CLIPTextModelWithProjection.from_pretrained(this.model, { progress_callback });
    }

    return {
      tokenizer: this.tokenizerInstance,
      model: this.modelInstance,
    };
  }
}

class MyEmbeddingPipeline {
  static task = "feature-extraction";
  static model = "Xenova/all-MiniLM-L6-v2";
  static instance = null;

  static async getInstance(progress_callback = null) {
    if (this.instance === null) {
      this.instance = pipeline(this.task, this.model, { progress_callback });
    }

    return this.instance;
  }
}

let modelsLoaded = false;

async function preloadModels() {
  if (modelsLoaded) return;
  
  try {
    await MyTranslationPipeline.getInstance((x) => {
      self.postMessage(x);
    });
    await MyCLIPPipeline.getInstance((x) => {
      self.postMessage(x);
    });
    modelsLoaded = true;
    self.postMessage({
      status: "ready",
    });
  } catch (error) {
    console.error("Error loading models:", error);
    self.postMessage({
      status: "ready",
    });
  }
}

// preloadModels();

self.addEventListener("message", async (event) => {
  const { task, text, texts } = event.data;

  if (task === "embedding") {
    const embeddingPipeline = await MyEmbeddingPipeline.getInstance((x) => {
      console.log(`Embedding progress callback called with value: ${x}`);
      self.postMessage(x);
    });

    const output = await embeddingPipeline(text, {
      pooling: "mean",
      normalize: true,
    });

    self.postMessage({
      status: "embedding_complete",
      output: Array.from(output.data),
      dims: output.dims,
    });
  } else if (task === "clip_embedding") {
    const clipPipeline = await MyCLIPPipeline.getInstance((x) => {
      console.log(`CLIP progress callback called with value: ${x}`);
      self.postMessage(x);
    });

    const textInputs = clipPipeline.tokenizer(texts || [text], {
      padding: true,
      truncation: true,
    });

    const { text_embeds } = await clipPipeline.model(textInputs);

    self.postMessage({
      status: "clip_embedding_complete",
      output: Array.from(text_embeds.data),
      dims: text_embeds.dims,
    });
  } else {
    const textGenerator = await MyTranslationPipeline.getInstance((x) => {
      console.log(`progress callback called with value: ${x}`);
      self.postMessage(x);
    });

    let result = "";

    const streamer = new TextStreamer(textGenerator.tokenizer, {
      skip_prompt: true,
      callback_function: (chunk) => {
        result += chunk;
        self.postMessage({
          status: "update",
          output: result,
        });
      },
    });

    const output = await textGenerator(text, {
      max_new_tokens: 200,
      temperature: 0.9,
      repetition_penalty: 2.0,
      no_repeat_ngram_size: 3,
      streamer,
    });

    self.postMessage({
      status: "complete",
      output: output,
    });
  }
});
