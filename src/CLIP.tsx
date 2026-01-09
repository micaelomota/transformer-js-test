import { useState, useRef, useEffect } from "react";
import { CLIPHandler } from "./CLIPHandler";

interface CLIPProps {
  worker: Worker | null;
  onMessage: (handler: CLIPHandler) => void;
}

export default function CLIP({ worker, onMessage }: CLIPProps) {
  const [input, setInput] = useState("a photo of a car\na photo of a football match");
  const [output, setOutput] = useState("");
  const [disabled, setDisabled] = useState(false);
  const handlerRef = useRef<CLIPHandler | null>(null);

  useEffect(() => {
    if (worker && !handlerRef.current) {
      handlerRef.current = new CLIPHandler(worker, setOutput, setDisabled);
      onMessage(handlerRef.current);
    }
  }, [worker, onMessage]);

  const generateCLIPEmbedding = () => {
    if (handlerRef.current) {
      const texts = input
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      handlerRef.current.generate(texts);
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl shadow-xl p-8 mt-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">CLIP Text Embeddings</h2>
        <p className="text-sm text-gray-500">
          Model: <span className="font-semibold text-gray-700">Xenova/clip-vit-base-patch16</span>
        </p>
      </div>
      <div className="mb-4">
        <p className="text-sm text-gray-600 mb-2">
          Enter multiple texts (one per line) to compute CLIP text embeddings:
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col">
          <label className="text-sm font-semibold text-gray-700 mb-2">
            Input Texts (one per line)
          </label>
          <textarea
            value={input}
            rows={6}
            onChange={(e) => setInput(e.target.value)}
            className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none transition-all resize-none font-medium text-gray-800"
            placeholder="a photo of a car&#10;a photo of a football match"
          ></textarea>
        </div>

        <div className="flex flex-col">
          <label className="text-sm font-semibold text-gray-700 mb-2">
            CLIP Embeddings
          </label>
          <textarea
            value={output}
            rows={6}
            readOnly
            className="w-full p-4 border-2 border-gray-200 rounded-lg bg-gray-50 resize-none font-mono text-sm text-gray-800"
            placeholder="CLIP embeddings will appear here..."
          ></textarea>
        </div>
      </div>

      <button
        disabled={disabled}
        onClick={generateCLIPEmbedding}
        className="mt-6 px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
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
        {disabled ? "Generating..." : "Generate CLIP Embeddings"}
      </button>
    </div>
  );
}
