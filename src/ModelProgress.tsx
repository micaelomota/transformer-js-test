import Progress from "./Progress";
import type { ProgressItem } from "./types";

interface ModelProgressProps {
  ready: boolean | null;
  progressItems: ProgressItem[];
}

export default function ModelProgress({ ready, progressItems }: ModelProgressProps) {
  return (
    <div className="w-full max-w-4xl mt-8">
      {ready === false && progressItems.length > 0 && (
        <div className="bg-linear-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-lg p-6 mb-4 shadow-md">
          <div className="flex items-center gap-3 mb-2">
            <svg
              className="animate-spin h-6 w-6 text-blue-600"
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
            <label className="text-blue-800 font-semibold text-lg">
              Loading AI Models...
            </label>
          </div>
          <p className="text-blue-600 text-sm ml-9">
            Downloading models from Hugging Face (only runs once)
          </p>
        </div>
      )}
      <div className="space-y-3">
        {progressItems.map((data: ProgressItem) => (
          <div key={data.file} className="bg-white rounded-lg shadow-md p-4 border border-gray-200">
            <Progress text={data.file} percentage={data.progress} />
          </div>
        ))}
      </div>
    </div>
  );
}
