import { useState, useRef, useEffect } from "react";
import { EmbeddingHandler } from "./EmbeddingHandler";

interface EmbeddingProps {
  worker: Worker | null;
  onMessage: (handler: EmbeddingHandler) => void;
}

export default function Embedding({ worker, onMessage }: EmbeddingProps) {
  const [input, setInput] = useState("Hello world");
  const [output, setOutput] = useState("");
  const [disabled, setDisabled] = useState(false);
  const handlerRef = useRef<EmbeddingHandler | null>(null);

  useEffect(() => {
    if (worker && !handlerRef.current) {
      handlerRef.current = new EmbeddingHandler(worker, setOutput, setDisabled);
      onMessage(handlerRef.current);
    }
  }, [worker, onMessage]);

  const generateEmbedding = () => {
    if (handlerRef.current) {
      handlerRef.current.generate(input);
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl shadow-xl p-8 mt-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Text Embeddings</h2>
        <p className="text-sm text-gray-500">
          Model: <span className="font-semibold text-gray-700">Xenova/all-MiniLM-L6-v2</span>
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col">
          <label className="text-sm font-semibold text-gray-700 mb-2">
            Input Text
          </label>
          <textarea
            value={input}
            rows={6}
            onChange={(e) => setInput(e.target.value)}
            className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition-all resize-none font-medium text-gray-800"
            placeholder="Enter text to generate embeddings..."
          ></textarea>
        </div>

        <div className="flex flex-col">
          <label className="text-sm font-semibold text-gray-700 mb-2">
            Embedding Vector
          </label>
          <textarea
            value={output}
            rows={6}
            readOnly
            className="w-full p-4 border-2 border-gray-200 rounded-lg bg-gray-50 resize-none font-mono text-sm text-gray-800"
            placeholder="Embedding vector will appear here..."
          ></textarea>
        </div>
      </div>

      <button
        disabled={disabled}
        onClick={generateEmbedding}
        className="mt-6 px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
      >
        {disabled && (
          <svg
            className="animate-spin h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {disabled ? "Generating..." : "Generate Embedding"}
      </button>
    </div>
  );
}
