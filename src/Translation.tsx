import { useState, useRef, useEffect } from "react";
import LanguageSelector from "./LanguageSelector";
import { TranslationHandler } from "./TranslationHandler";

interface TranslationProps {
  worker: Worker | null;
  onMessage: (handler: TranslationHandler) => void;
}

export default function Translation({ worker, onMessage }: TranslationProps) {
  const [input, setInput] = useState("I love walking my dog.");
  const [sourceLanguage, setSourceLanguage] = useState("eng_Latn");
  const [targetLanguage, setTargetLanguage] = useState("por_Latn");
  const [output, setOutput] = useState("");
  const [disabled, setDisabled] = useState(false);
  const handlerRef = useRef<TranslationHandler | null>(null);

  useEffect(() => {
    if (worker && !handlerRef.current) {
      handlerRef.current = new TranslationHandler(worker, setOutput, setDisabled);
      onMessage(handlerRef.current);
    }
  }, [worker, onMessage]);

  const translate = () => {
    if (handlerRef.current) {
      handlerRef.current.translate(input, sourceLanguage, targetLanguage);
    }
  };

  return (
    <div className="w-full bg-white rounded-2xl shadow-xl p-8">
      <div className="mb-4">
        <p className="text-sm text-gray-500">
          Model: <span className="font-semibold text-gray-700">Xenova/LaMini-Flan-T5-783M</span>
        </p>
      </div>
      <div className="flex gap-4 mb-6">
        <LanguageSelector
          type={"Source"}
          defaultLanguage={"eng_Latn"}
          onChange={(x) => setSourceLanguage(x.target.value)}
        />
        <LanguageSelector
          type={"Target"}
          defaultLanguage={"fra_Latn"}
          onChange={(x) => setTargetLanguage(x.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col">
          <label className="text-sm font-semibold text-gray-700 mb-2">
            Source Text
          </label>
          <textarea
            value={input}
            rows={6}
            onChange={(e) => setInput(e.target.value)}
            className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all resize-none font-medium text-gray-800"
            placeholder="Enter text to translate..."
          ></textarea>
        </div>

        <div className="flex flex-col">
          <label className="text-sm font-semibold text-gray-700 mb-2">
            Translation
          </label>
          <textarea
            value={output}
            rows={6}
            readOnly
            className="w-full p-4 border-2 border-gray-200 rounded-lg bg-gray-50 resize-none font-medium text-gray-800"
            placeholder="Translation will appear here..."
          ></textarea>
        </div>
      </div>

      <button
        disabled={disabled}
        onClick={translate}
        className="mt-6 px-8 py-3 bg-linear-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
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
        {disabled ? "Translating..." : "Translate"}
      </button>
    </div>
  );
}
