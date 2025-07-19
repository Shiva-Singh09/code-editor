"use client";

import React, { useState, useEffect, createContext, useRef } from "react";
import Preloader from "./Preloader";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Swal from "sweetalert2";

// Dynamic import of monaco for client only
// import * as monaco from "monaco-editor/esm/vs/editor/editor.api";

import {
  askFileName,
  saveFiles,
  getFiles,
  detectLanguageFromFileName,
} from "./script";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const EditorContext = createContext({
  createNewFile: () => {},
  toggleSidebar: () => {},
  sidebarHidden: false,
  setEditorRef: () => {},
});

export default function Layout({ children }) {
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);
  const [language, setLanguage] = useState("javascript");
  const [editorTheme, setEditorTheme] = useState("vs-dark");
  const [files, setFiles] = useState(() => getFiles());
  const [currentFile, setCurrentFile] = useState(null);
  const [saveMessageVisible, setSaveMessageVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [monaco, setMonaco] = useState(null);

  const filesRef = useRef(files);
  
  useEffect(() => {
    filesRef.current = files;
  }, [files]);
  
  const currentFileRef = useRef(currentFile);
  
  useEffect(() => {
    currentFileRef.current = currentFile;
  }, [currentFile]);

  // Hold reference to Monaco Editor instance
  const editorRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem("editorTheme");
    if (savedTheme) setEditorTheme(savedTheme);
  }, []);


  useEffect(() => {
    setHasMounted(true);
    if (window.innerWidth < 768) setSidebarHidden(true);

    import("monaco-editor/esm/vs/editor/editor.api").then((monacoModule) => {
      setMonaco(monacoModule);
    });
  }, []);

  if (!hasMounted) return null;
  if (loading) return <Preloader />;

  const toggleSidebar = () => setSidebarHidden((v) => !v);

  const toggleTheme = () => {
    const newTheme = editorTheme === "vs-dark" ? "vs" : "vs-dark";
    setEditorTheme(newTheme);
    localStorage.setItem("editorTheme", newTheme);
  };

  const showSaveMessage = () => {
    setSaveMessageVisible(true);
    setTimeout(() => setSaveMessageVisible(false), 2000);
  };

const createNewFile = async () => {
  if (!monaco) {
    Swal.fire("Please wait...", "Monaco editor is still loading", "info");
    return;
  }

  // ✅ Restrict user to only 5 files
  if (Object.keys(files).length >= 5) {
    Swal.fire({
      icon: "warning",
      title: "File Limit Reached",
      text: "You can only create up to 5 files. Please delete one to create a new file.",
    });
    return;
  }

  const name = await askFileName("Enter new file name:");
  if (!name) return;

  if (files[name]) {
    const overwrite = await Swal.fire({
      title: `File "${name}" already exists.`,
      text: "Do you want to overwrite it?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, overwrite",
      cancelButtonText: "No",
    });
    if (!overwrite.isConfirmed) return;
  }

  const newFiles = { ...files, [name]: "// New file..." };
  setFiles(newFiles);
  saveFiles(newFiles);
  setCurrentFile(name);
  const lang = detectLanguageFromFileName(name);
  setLanguage(lang);

  const uri = monaco.Uri.file(name);
  const existingModel = monaco.editor.getModel(uri);
  if (!existingModel) {
    monaco.editor.createModel("// New file...", lang, uri);
  }

  showSaveMessage();

  // SweetAlert success message after creating the file
  Swal.fire({
    icon: "success",
    title: "File Created",
    text: `File "${name}" has been created successfully.`,
    timer: 1500,
    showConfirmButton: false,
  });
};



  const loadFile = (name) => {
    if (!monaco) return;
    if (!files[name]) return;
    setCurrentFile(name);
    setLanguage(detectLanguageFromFileName(name));

    const uri = monaco.Uri.file(name);
    const existingModel = monaco.editor.getModel(uri);
    if (!existingModel) {
      monaco.editor.createModel(files[name], detectLanguageFromFileName(name), uri);
    }
  };

  const renameFile = async (oldName) => {
    if (!monaco) {
      Swal.fire("Please wait...", "Monaco editor is still loading", "info");
      return;
    }

    const newName = await askFileName("Rename file", oldName);
    if (!newName || newName === oldName) return;

    if (files[newName]) {
      await Swal.fire({
        icon: "error",
        title: "Rename Error",
        text: "File with that name already exists!",
      });
      return;
    }

    const newFiles = { ...files };
    newFiles[newName] = newFiles[oldName];
    delete newFiles[oldName];
    setFiles(newFiles);
    saveFiles(newFiles);

    if (currentFile === oldName) setCurrentFile(newName);
  };

 const deleteFile = async (name) => {
  if (!monaco) {
    Swal.fire("Please wait...", "Monaco editor is still loading", "info");
    return;
  }

  if (!files[name]) return;

  const confirmed = await Swal.fire({
    title: `Delete "${name}"?`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Delete",
    cancelButtonText: "Cancel",
  });

  if (!confirmed.isConfirmed) return;

  const newFiles = { ...files };
  delete newFiles[name];
  setFiles(newFiles);
  saveFiles(newFiles);

  // ✅ Dispose Monaco model if exists
  const model = monaco.editor.getModels().find((model) => model.uri.path === `/${name}`);
  if (model) model.dispose();

  // ✅ Switch to another file if current file was deleted
  if (currentFile === name) {
    const remainingFiles = Object.keys(newFiles);
    if (remainingFiles.length > 0) {
      const nextFile = remainingFiles[0];
      setCurrentFile(nextFile);
      setLanguage(detectLanguageFromFileName(nextFile));
    } else {
      setCurrentFile(null);
    }
  }
};


  const downloadFile = (name) => {
    if (!files[name]) return;
    const content = files[name];
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

// const currentFileRef = useRef(currentFile);


  // This is the key change: use editorRef.current.getValue() to get live content

const saveCurrentFile = async () => {
  if (!monaco) {
    Swal.fire("Please wait...", "Monaco editor is still loading", "info");
    return;
  }

  let name = currentFileRef.current; // Use ref here

  const editorContent = editorRef.current?.getValue() ?? "";

  // Use fresh files from ref to avoid stale closure
  const allFiles = { ...filesRef.current };

  if (!name) {
    // Check file count before asking for new file name
    if (Object.keys(allFiles).length >= 5) {
      Swal.fire({
        icon: "warning",
        title: "File Limit Reached",
        text: "You can only have up to 5 files. Please delete a file before creating a new one.",
      });
      return;
    }

    const inputName = await askFileName("Enter file name to save:");
    if (!inputName || inputName.trim() === "") {
      await Swal.fire({
        icon: "error",
        title: "Save Error",
        text: "File name is required!",
      });
      return;
    }

    if (allFiles[inputName]) {
      const overwrite = await Swal.fire({
        title: `File "${inputName}" already exists.`,
        text: "Do you want to overwrite it?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, overwrite",
        cancelButtonText: "No",
      });
      if (!overwrite.isConfirmed) return;
    }

    name = inputName;
  }

  const updatedFiles = { ...allFiles, [name]: editorContent };
  setFiles(updatedFiles);
  saveFiles(updatedFiles);

  setCurrentFile(name);
  setLanguage(detectLanguageFromFileName(name));

  const uri = monaco.Uri.file(name);
  const existingModel = monaco.editor.getModel(uri);
  if (!existingModel) {
    monaco.editor.createModel(editorContent, detectLanguageFromFileName(name), uri);
  }

  Swal.fire({
    icon: "success",
    title: "Saved!",
    text: `File "${name}" has been saved successfully.`,
    timer: 1500,
    showConfirmButton: false,
  });
};





  // Expose setter for editorRef so your Monaco Editor component can pass its instance
  const setEditorRef = (editorInstance) => {
    editorRef.current = editorInstance;
  };

  return (
    <EditorContext.Provider
      value={{
        language,
        setLanguage,
        editorTheme,
        toggleTheme,
        createNewFile,
        showSaveMessage,
        sidebarHidden,
        toggleSidebar,
        files,
        currentFile,
        setCurrentFile,
        saveCurrentFile,
        setFiles,
        setEditorRef, 
      }}
    >
      <div
        className={`flex flex-col min-h-screen font-sans ${
          editorTheme === "vs-dark" ? "bg-gray-900 text-white" : "bg-white text-gray-900"
        }`}
      >
        {/* Navbar */}
        {/* ... your navbar and sidebar code unchanged */}
        <nav className="bg-gray-900 text-white px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <button onClick={toggleSidebar} className="md:hidden text-2xl focus:outline-none">
              &#9776;
            </button>
            <h1 className="text-xl font-bold">CodeCraft</h1>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <span
              className="text-sm font-medium truncate max-w-[300px]"
              title={currentFile || "No File Selected"}
            >
              📄 {currentFile || "No File Selected"}
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-white text-black px-2 py-1 rounded text-sm"
            >
              <option value="c">C</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="javascript">JavaScript</option>
            </select>
            <button
              onClick={toggleTheme}
              className={`px-3 py-1 rounded text-sm ${
                editorTheme === "vs-dark"
                  ? "bg-gray-700 hover:bg-gray-600 text-white"
                  : "bg-gray-300 hover:bg-gray-400 text-gray-900"
              }`}
            >
              {editorTheme === "vs-dark" ? "🌞 Light" : "🌙 Dark"}
            </button>
            <button
              onClick={saveCurrentFile}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
            >
              💾 Save
            </button>
          </div>
        </nav>

        {/* Mobile Controls */}
        <div
          className={`flex md:hidden justify-start gap-2 px-4 py-2 text-sm ${
            editorTheme === "vs-dark" ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-900"
          }`}
        >
          <h2 className="text-lg font-semibold truncate max-w-full">{currentFile || "No File"}</h2>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-white text-black px-2 py-1 rounded text-sm"
          >
            <option value="c">C</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="javascript">JavaScript</option>
          </select>
          <button
            onClick={toggleTheme}
            className={`px-3 py-1 rounded ${
              editorTheme === "vs-dark"
                ? "bg-gray-700 hover:bg-gray-600 text-white"
                : "bg-gray-300 hover:bg-gray-400 text-gray-900"
            }`}
          >
            {editorTheme === "vs-dark" ? "🌞" : "🌙"}
          </button>
          <button
            onClick={createNewFile}
            className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-white"
          >
            + New File
          </button>
          <button
            onClick={saveCurrentFile}
            className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-white"
          >
            💾 Save
          </button>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div
            id="sidebar"
            className={`transition-transform duration-300 md:relative fixed md:translate-x-0 ${
              sidebarHidden ? "-translate-x-full" : "translate-x-0"
            } w-64 p-4 overflow-y-auto z-50 h-full md:h-auto ${
              editorTheme === "vs-dark"
                ? "bg-gray-800 border-gray-700 text-white"
                : "bg-gray-100 border-gray-300 text-gray-900"
            }`}
          >
            {/* ...files list and buttons */}
            <h2 className="text-lg font-semibold mb-3">📁 Files</h2>
            <div className="space-y-2 text-sm max-h-60 overflow-y-auto">
              {Object.keys(files).length === 0 ? (
                <p className="text-gray-500 italic">No files yet</p>
              ) : (
                Object.keys(files).map((file) => (
                  <div
                    key={file}
                    className={`flex items-center justify-between px-2 py-1 rounded text-sm cursor-pointer ${
                      file === currentFile
                        ? editorTheme === "vs-dark"
                          ? "bg-gray-700"
                          : "bg-gray-200"
                        : editorTheme === "vs-dark"
                        ? "hover:bg-gray-700"
                        : "hover:bg-gray-100"
                    }`}
                  >
                    <button
                      title={file}
                      onClick={() => loadFile(file)}
                      className="text-left truncate flex-1"
                    >
                      {file.length > 15 ? file.slice(0, 12) + "..." : file}
                    </button>
                    <div className="flex gap-1">
                      <button
                        className="text-xs bg-blue-400 hover:bg-blue-500 px-2 py-1 rounded text-white"
                        onClick={() => renameFile(file)}
                      >
                        ✏
                      </button>
                      <button
                        className="text-xs bg-red-500 hover:bg-red-600 px-2 py-1 rounded text-white"
                        onClick={() => deleteFile(file)}
                      >
                        🗑
                      </button>
                      <button
                        className="text-xs bg-yellow-400 hover:bg-yellow-500 px-2 py-1 rounded"
                        onClick={() => downloadFile(file)}
                      >
                        ⬇
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <button
              onClick={createNewFile}
              className="bg-blue-500 hover:bg-blue-600 text-white w-full mt-4 py-2 rounded text-sm"
            >
              + New File
            </button>
          </div>

          {/* Editor content */}
          <main className="flex-1 flex flex-col p-4 overflow-hidden">{children}</main>
        </div>

        {/* Save success message */}
        <div
          className={`fixed top-40 right-4 px-4 py-2 rounded shadow-md transition-opacity duration-500 ease-in-out z-50 ${
            saveMessageVisible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          } ${editorTheme === "vs-dark" ? "bg-green-600 text-white" : "bg-green-400 text-black"}`}
        >
          File saved
        </div>
      </div>
    </EditorContext.Provider>
  );
}
