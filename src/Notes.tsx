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
    <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-col items-center">
        <div className="flex gap-3 items-start max-w-4xl w-full">
          <div className="flex-1 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search notes semantically..."
              className="w-full px-4 py-2.5 pl-10 pr-4 bg-white rounded-lg shadow-sm border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-gray-900 placeholder-gray-400 text-sm"
            />
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
              {isGeneratingEmbedding ? (
                <svg
                  className="animate-spin h-5 w-5 text-blue-500"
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
          {!isCreating && (
            <button
              onClick={() => setIsCreating(true)}
              className="px-4 py-2.5 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 hover:shadow-md transition-all duration-200 font-medium text-sm whitespace-nowrap"
            >
              Take a note
            </button>
          )}
        </div>
        {searchQuery.trim() && (
          <div className="mt-2 flex items-center gap-2 max-w-4xl w-full justify-center">
            <p className="text-xs font-medium text-gray-600">
              Found <span className="text-blue-600 font-bold">{filteredNotes.length}</span> note{filteredNotes.length !== 1 ? "s" : ""}
            </p>
            {filteredNotes.length > 0 && (
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                sorted by relevance
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mb-6 flex justify-center">
        <div className="max-w-2xl w-full">
          {isCreating && (
            <div className="bg-white rounded-lg shadow-lg p-4 border border-gray-200">
            <input
              type="text"
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              placeholder="Title"
              className="w-full mb-2 p-2 border-none outline-none text-lg font-semibold text-gray-900 placeholder-gray-400"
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
              className="w-full p-2 border-none outline-none resize-none text-gray-700 placeholder-gray-400"
              onBlur={() => {
                if (!newNoteTitle.trim() && !newNoteContent.trim()) {
                  setIsCreating(false);
                }
              }}
            />
            <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-100">
              <button
                onClick={() => {
                  setIsCreating(false);
                  setNewNoteTitle("");
                  setNewNoteContent("");
                }}
                className="px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded transition-colors"
              >
                Cancel
              </button>
              {(newNoteTitle.trim() || newNoteContent.trim()) && (
                <button
                  onClick={handleCreateNote}
                  className="px-5 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors font-medium text-sm"
                >
                  Save
                </button>
              )}
            </div>
          </div>
          )}
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gray-100 flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-600 text-xl font-medium mb-2">No notes yet</p>
          <p className="text-gray-500">Create your first note to get started!</p>
        </div>
      ) : filteredNotes.length === 0 && searchQuery.trim() ? (
        <div className="text-center py-20">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-blue-50 flex items-center justify-center">
            <svg className="w-12 h-12 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className="text-gray-600 text-xl font-medium mb-2">No notes found</p>
          <p className="text-gray-500">Try a different search query</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredNotes.map(({ note, similarity }) => (
            <div
              key={note.id}
              className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-200 p-5 min-h-[180px] flex flex-col border border-gray-100 hover:border-gray-200 group"
            >
              {editingId === note.id ? (
                <>
                  <input
                    type="text"
                    value={editNoteTitle}
                    onChange={(e) => setEditNoteTitle(e.target.value)}
                    placeholder="Title"
                    className="w-full mb-3 p-2 border-2 border-blue-200 rounded-lg outline-none focus:border-blue-500 text-lg font-semibold text-gray-900"
                    autoFocus
                  />
                  <textarea
                    value={editNoteContent}
                    onChange={(e) => setEditNoteContent(e.target.value)}
                    placeholder="Content"
                    rows={8}
                    className="w-full mb-3 p-2 border-2 border-blue-200 rounded-lg outline-none focus:border-blue-500 resize-none text-gray-700 flex-grow"
                  />
                  <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
                    <button
                      onClick={handleCancelEdit}
                      className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSaveEdit(note.id)}
                      className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
                    >
                      Save
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {searchQuery.trim() && similarity > 0 && (
                    <div className="mb-3">
                      <span className="inline-flex items-center px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-xs font-bold rounded-full shadow-sm">
                        {(similarity * 100).toFixed(1)}% match
                      </span>
                    </div>
                  )}
                  {note.title && (
                    <h3 className="font-bold text-gray-900 mb-3 break-words text-lg leading-tight">
                      {note.title}
                    </h3>
                  )}
                  {note.content && (
                    <p className="text-gray-700 mb-4 break-words whitespace-pre-wrap flex-grow leading-relaxed">
                      {note.content}
                    </p>
                  )}
                  <div className="flex justify-between items-center mt-auto pt-4 border-t border-gray-100">
                    <span className="text-xs text-gray-500 font-medium">
                      {new Date(note.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <div className="flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleStartEdit(note)}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        title="Edit note"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        title="Delete note"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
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
