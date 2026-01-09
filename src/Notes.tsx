import { useState, useEffect, useRef } from "react";
import type { WorkerMessage } from "./types";

interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  embedding?: number[];
}

interface NotesProps {
  worker: Worker;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  
  return dotProduct / denominator;
}

export default function Notes({ worker }: NotesProps) {
  const [notes, setNotes] = useState<Note[]>(() => {
    const savedNotes = localStorage.getItem("notes");
    if (savedNotes) {
      try {
        return JSON.parse(savedNotes);
      } catch (error) {
        console.error("Failed to parse saved notes:", error);
        return [];
      }
    }
    return [];
  });
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [editNoteTitle, setEditNoteTitle] = useState("");
  const [editNoteContent, setEditNoteContent] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchEmbedding, setSearchEmbedding] = useState<number[] | null>(null);
  const [isGeneratingEmbedding, setIsGeneratingEmbedding] = useState(false);
  const noteInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    localStorage.setItem("notes", JSON.stringify(notes));
  }, [notes]);

  const generateEmbedding = (text: string, isForSearch: boolean = false): Promise<number[]> => {
    return new Promise((resolve) => {
      setIsGeneratingEmbedding(true);
      
      const handleMessage = (e: MessageEvent<WorkerMessage>) => {
        const data = e.data;
        if (data.status === "embedding_complete" && Array.isArray(data.output) && typeof data.output[0] === "number") {
          worker.removeEventListener("message", handleMessage);
          setIsGeneratingEmbedding(false);
          const embedding = data.output as number[];
          
          if (isForSearch) {
            setSearchEmbedding(embedding);
          }
          
          resolve(embedding);
        }
      };
      worker.addEventListener("message", handleMessage);
      worker.postMessage({
        task: "embedding",
        text: text,
      });
    });
  };

  const handleCreateNote = async () => {
    if (newNoteTitle.trim() || newNoteContent.trim()) {
      const noteText = `${newNoteTitle.trim()} ${newNoteContent.trim()}`.trim();
      const embedding = await generateEmbedding(noteText);
      
      const note: Note = {
        id: Date.now().toString(),
        title: newNoteTitle.trim(),
        content: newNoteContent.trim(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        embedding: embedding,
      };
      setNotes([note, ...notes]);
      setNewNoteTitle("");
      setNewNoteContent("");
      setIsCreating(false);
    }
  };

  const handleStartEdit = (note: Note) => {
    setEditingId(note.id);
    setEditNoteTitle(note.title);
    setEditNoteContent(note.content);
  };

  const handleSaveEdit = async (id: string) => {
    const note = notes.find((n) => n.id === id);
    if (!note) return;

    const noteText = `${editNoteTitle.trim()} ${editNoteContent.trim()}`.trim();
    const embedding = await generateEmbedding(noteText);

    setNotes(
      notes.map((note) =>
        note.id === id
          ? {
              ...note,
              title: editNoteTitle.trim(),
              content: editNoteContent.trim(),
              updatedAt: Date.now(),
              embedding: embedding,
            }
          : note
      )
    );
    setEditingId(null);
    setEditNoteTitle("");
    setEditNoteContent("");
  };

  const handleDeleteNote = (id: string) => {
    setNotes(notes.filter((note) => note.id !== id));
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditNoteTitle("");
    setEditNoteContent("");
  };

  useEffect(() => {
    if (isCreating && noteInputRef.current) {
      noteInputRef.current.focus();
    }
  }, [isCreating]);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      await generateEmbedding(query, true);
    } else {
      setSearchEmbedding(null);
    }
  };

  interface NoteWithSimilarity {
    note: Note;
    similarity: number;
  }

  const getFilteredNotes = (): NoteWithSimilarity[] => {
    if (!searchQuery.trim() || !searchEmbedding) {
      return notes.map((note) => ({ note, similarity: 0 }));
    }

    const notesWithSimilarity = notes
      .filter((note) => note.embedding)
      .map((note) => ({
        note,
        similarity: cosineSimilarity(searchEmbedding, note.embedding!),
      }))
      .filter((item) => item.similarity > 0.1)
      .sort((a, b) => b.similarity - a.similarity);

    return notesWithSimilarity;
  };

  const filteredNotes = getFilteredNotes();

  return (
    <div className="max-w-7xl mx-auto px-4">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Notes</h2>
        <p className="text-gray-600">Capture your thoughts and ideas</p>
      </div>

      <div className="mb-6 max-w-2xl mx-auto">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search notes semantically..."
            className="w-full px-4 py-3 pl-10 pr-10 bg-white rounded-lg shadow-md border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-gray-800"
          />
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
            {isGeneratingEmbedding ? (
              <svg
                className="animate-spin h-5 w-5 text-gray-400"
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
            ) : (
              <svg
                className="h-5 w-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            )}
          </div>
        </div>
        {searchQuery.trim() && (
          <p className="mt-2 text-sm text-gray-600">
            Found {filteredNotes.length} note{filteredNotes.length !== 1 ? "s" : ""} matching your search
            {filteredNotes.length > 0 && (
              <span className="ml-2 text-gray-500">
                (sorted by relevance)
              </span>
            )}
          </p>
        )}
      </div>

      <div className="mb-6">
        {!isCreating ? (
          <div
            onClick={() => setIsCreating(true)}
            className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-4 cursor-text border-2 border-gray-200 hover:shadow-lg transition-shadow"
          >
            <p className="text-gray-500">Take a note...</p>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-4 border-2 border-gray-300">
            <input
              type="text"
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              placeholder="Title"
              className="w-full mb-2 p-2 border-none outline-none text-lg font-semibold text-gray-800"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  noteInputRef.current?.focus();
                }
              }}
            />
            <textarea
              ref={noteInputRef}
              value={newNoteContent}
              onChange={(e) => setNewNoteContent(e.target.value)}
              placeholder="Take a note..."
              rows={3}
              className="w-full p-2 border-none outline-none resize-none text-gray-700"
              onBlur={() => {
                if (!newNoteTitle.trim() && !newNoteContent.trim()) {
                  setIsCreating(false);
                }
              }}
            />
            <div className="flex justify-end gap-2 mt-2">
              <button
                onClick={() => {
                  setIsCreating(false);
                  setNewNoteTitle("");
                  setNewNoteContent("");
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
        {isCreating && (newNoteTitle.trim() || newNoteContent.trim()) && (
          <div className="max-w-2xl mx-auto mt-2 flex justify-end">
            <button
              onClick={handleCreateNote}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Save
            </button>
          </div>
        )}
      </div>

      {notes.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No notes yet. Create your first note!</p>
        </div>
      ) : filteredNotes.length === 0 && searchQuery.trim() ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No notes found matching your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredNotes.map(({ note, similarity }) => (
            <div
              key={note.id}
              className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow min-h-[150px] flex flex-col"
            >
              {editingId === note.id ? (
                <>
                  <input
                    type="text"
                    value={editNoteTitle}
                    onChange={(e) => setEditNoteTitle(e.target.value)}
                    placeholder="Title"
                    className="w-full mb-2 p-1 border border-gray-300 rounded outline-none text-lg font-semibold text-gray-800"
                    autoFocus
                  />
                  <textarea
                    value={editNoteContent}
                    onChange={(e) => setEditNoteContent(e.target.value)}
                    placeholder="Content"
                    rows={6}
                    className="w-full mb-2 p-1 border border-gray-300 rounded outline-none resize-none text-gray-700 flex-grow"
                  />
                  <div className="flex justify-end gap-2 mt-2">
                    <button
                      onClick={handleCancelEdit}
                      className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSaveEdit(note.id)}
                      className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {searchQuery.trim() && similarity > 0 && (
                    <div className="mb-2">
                      <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                        {(similarity * 100).toFixed(1)}% match
                      </span>
                    </div>
                  )}
                  {note.title && (
                    <h3 className="font-semibold text-gray-800 mb-2 break-words">
                      {note.title}
                    </h3>
                  )}
                  {note.content && (
                    <p className="text-gray-700 mb-3 break-words whitespace-pre-wrap flex-grow">
                      {note.content}
                    </p>
                  )}
                  <div className="flex justify-between items-center mt-auto pt-2 border-t border-gray-100">
                    <span className="text-xs text-gray-500">
                      {new Date(note.updatedAt).toLocaleDateString()}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStartEdit(note)}
                        className="text-gray-600 hover:text-blue-600 transition-colors text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="text-gray-600 hover:text-red-600 transition-colors text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
