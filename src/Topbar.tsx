import { useState } from "react";

type View = "home" | "notes";

interface TopbarProps {
  currentView: View;
  onViewChange: (view: View) => void;
}

export default function Topbar({ currentView, onViewChange }: TopbarProps) {
  return (
    <nav className="w-full bg-white shadow-md mb-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex space-x-8">
            <button
              onClick={() => onViewChange("home")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === "home"
                  ? "bg-blue-600 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Home
            </button>
            <button
              onClick={() => onViewChange("notes")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                currentView === "notes"
                  ? "bg-blue-600 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Notes
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
