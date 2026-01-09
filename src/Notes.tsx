import { useState, useEffect, useRef } from "react";

interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [editNoteTitle, setEditNoteTitle] = useState("");
  const [editNoteContent, setEditNoteContent] = useState("");
  const noteInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const savedNotes = localStorage.getItem("notes");
    if (savedNotes) {
      setNotes(JSON.parse(savedNotes));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("notes", JSON.stringify(notes));
  }, [notes]);

  const handleCreateNote = () => {
    if (newNoteTitle.trim() || newNoteContent.trim()) {
      const note: Note = {
        id: Date.now().toString(),
        title: newNoteTitle.trim(),
        content: newNoteContent.trim(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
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

  const handleSaveEdit = (id: string) => {
    setNotes(
      notes.map((note) =>
        note.id === id
          ? {
              ...note,
              title: editNoteTitle.trim(),
              content: editNoteContent.trim(),
              updatedAt: Date.now(),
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

  return (
    <div className="max-w-7xl mx-auto px-4">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Notes</h2>
        <p className="text-gray-600">Capture your thoughts and ideas</p>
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {notes.map((note) => (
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
