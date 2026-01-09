import { useEffect, useRef, useState, useCallback } from "react";
import "./App.css";

import Topbar from "./Topbar";
import Translation from "./Translation";
import CLIP from "./CLIP";
import ModelProgress from "./ModelProgress";
import Notes from "./Notes";
import { TranslationHandler } from "./TranslationHandler";
import { CLIPHandler } from "./CLIPHandler";
import type { ProgressItem, WorkerMessage } from "./types";

function App() {
  const [currentView, setCurrentView] = useState<"home" | "notes">("home");
  const workerRef = useRef<Worker | null>(null);
  const [workerInstance] = useState<Worker>(() => {
    return new Worker(new URL("./worker.js", import.meta.url), {
      type: "module",
    });
  });
  const [ready, setReady] = useState<boolean | null>(false);
  const [progressItems, setProgressItems] = useState<ProgressItem[]>([]);
  const translationHandlerRef = useRef<TranslationHandler | null>(null);
  const clipHandlerRef = useRef<CLIPHandler | null>(null);

  useEffect(() => {
    workerRef.current = workerInstance;

    const onMessageReceived = (e: MessageEvent<WorkerMessage>) => {
      const data = e.data;
      switch (data.status) {
        case "initiate":
          setReady(false);
          if (data.file) {
            const file = data.file;
            setProgressItems((prev: ProgressItem[]) => [...prev, { file, progress: 0 }]);
          }
          break;

        case "progress":
          if (data.file !== undefined && data.progress !== undefined) {
            const file = data.file;
            const progress = data.progress;
            setProgressItems((prev: ProgressItem[]) =>
              prev.map((item: ProgressItem) => {
                if (item.file === file) {
                  return { ...item, progress };
                }
                return item;
              })
            );
          }
          break;

        case "done":
          if (data.file) {
            const file = data.file;
            setProgressItems((prev: ProgressItem[]) => {
              const updated = prev.filter((item: ProgressItem) => item.file !== file);
              if (updated.length === 0) {
                setReady(true);
              }
              return updated;
            });
          }
          break;

        case "ready":
          setReady(true);
          break;

        case "update":
        case "complete":
          if (translationHandlerRef.current) {
            translationHandlerRef.current.handleMessage(data);
          }
          break;

        case "clip_embedding_complete":
          if (clipHandlerRef.current) {
            clipHandlerRef.current.handleMessage(data);
          }
          break;
      }
    };

    workerInstance.addEventListener("message", onMessageReceived);

    return () => {
      workerInstance.removeEventListener("message", onMessageReceived);
    };
  }, [workerInstance]);

  const registerTranslationHandler = useCallback((handler: TranslationHandler) => {
    translationHandlerRef.current = handler;
  }, []);

  const registerCLIPHandler = useCallback((handler: CLIPHandler) => {
    clipHandlerRef.current = handler;
  }, []);

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100">
      <Topbar currentView={currentView} onViewChange={setCurrentView} />
      <div className={"py-4 px-4"}>
        {currentView === "home" ? (
          <>
            <h1 className="text-5xl font-bold text-center bg-linear-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-8">
              Transformer.js Translator
            </h1>
            <div className="max-w-4xl mx-auto flex flex-col items-center">
              <Translation
                worker={workerInstance}
                onMessage={registerTranslationHandler}
              />
              <CLIP
                worker={workerInstance}
                onMessage={registerCLIPHandler}
              />
              <ModelProgress ready={ready} progressItems={progressItems} />
            </div>
          </>
        ) : (
          <Notes worker={workerInstance} />
        )}
      </div>
    </div>
  );
}

export default App;
