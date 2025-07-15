"use client";

import React, { useState, useEffect, useRef, useContext } from "react";
import MonacoEditor from "@monaco-editor/react";
import Swal from "sweetalert2";
import {
  askFileName,
  confirmOverwrite,
  confirmDelete,
  showInfo,
  showError,
  getFiles,
  saveFiles,
  detectLanguageFromFileName,
} from "./script";

import { EditorContext } from "./layout"; // 🔁 use your layout.js context

export default function Page() {
  const {
    language,
    setLanguage,
    editorTheme,
    toggleTheme,
    createNewFile,
    showSaveMessage,
  } = useContext(EditorContext);

  const [files, setFiles] = useState(() => getFiles());
  const [currentFile, setCurrentFile] = useState(null);
  const [code, setCode] = useState("// Start coding...");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const editorRef = useRef(null);

  useEffect(() => {
    if (!currentFile) {
      setCode("// Start coding...");
      setLanguage("javascript");
      return;
    }
    const fileCode = files[currentFile] || "// Start coding...";
    setCode(fileCode);
    setLanguage(detectLanguageFromFileName(currentFile));
  }, [currentFile]);

  const onCodeChange = (newCode) => setCode(newCode);

  const handleEditorDidMount = (editor) => {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, async () => {
      await saveCurrentFile();
    });
  };

  const saveCurrentFile = async () => {
    if (!currentFile) {
      if (Object.keys(files).length >= 5) {
        await showInfo("Limit Reached!", "Login to create more than 5 files.");
        return;
      }

      const name = await askFileName("Enter file name to save:");
      if (!name) return;

      if (files[name]) {
        const overwrite = await confirmOverwrite(name);
        if (!overwrite) return;
      }

      const newFiles = { ...files, [name]: code };
      setFiles(newFiles);
      saveFiles(newFiles);
      setCurrentFile(name);
      showSaveMessage();
      return;
    }

    const newFiles = { ...files, [currentFile]: code };
    setFiles(newFiles);
    saveFiles(newFiles);
    showSaveMessage();
  };

  const loadFile = (name) => {
    if (!files[name]) return;
    setCurrentFile(name);
  };

  const renameFile = async (oldName) => {
    const newName = await askFileName("Rename file", oldName);
    if (!newName || newName === oldName) return;
    if (files[newName]) {
      await showError("Oops...", "File with that name already exists!");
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
    if (!files[name]) return;
    const confirmed = await confirmDelete(name);
    if (!confirmed) return;
    const newFiles = { ...files };
    delete newFiles[name];
    setFiles(newFiles);
    saveFiles(newFiles);
    if (currentFile === name) {
      setCurrentFile(null);
      setCode("// Start coding...");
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

  const collectInputsAndRun = async () => {
    if (!editorRef.current) return;

    const codeValue = editorRef.current.getValue();
    const lines = codeValue.split("\n");
    const inputPrompts = lines
      .map((line) => {
        const m = line.match(/\/\/\s*input\s*:\s*(.+)/i);
        return m ? m[1].trim() : null;
      })
      .filter(Boolean);

    let collectedInputs = [];

    for (let i = 0; i < inputPrompts.length; i++) {
      const { value: inputValue, isDismissed } = await Swal.fire({
        title: inputPrompts[i],
        input: "text",
        inputPlaceholder: "Enter here",
        showCancelButton: true,
      });
      if (isDismissed) {
        collectedInputs = [];
        break;
      }
      collectedInputs.push(inputValue);
    }

    if (collectedInputs.length === inputPrompts.length) {
      await runCode(collectedInputs.join("\n"));
    }
  };

  const runCode = async (inputText) => {
    if (!editorRef.current) return;

    const lang = language;
    const codeValue = editorRef.current.getValue();
    setInput(inputText);
    setOutput("Running...");

    try {
      let apiUrl = "";
      let body = {};

      if (lang === "c") {
        apiUrl = "https://codexweb.netlify.app/.netlify/functions/enforce-c";
        body = { code: codeValue, input: inputText };
      } else if (lang === "python") {
        apiUrl = "https://codexweb.netlify.app/.netlify/functions/enforce-python";
        body = { code: codeValue, input: inputText };
      } else if (lang === "java") {
        apiUrl = "https://codexweb.netlify.app/.netlify/functions/enforce-java";
        body = { code: codeValue, input: inputText };
      } else if (lang === "javascript") {
        try {
          const func = new Function(inputText, codeValue);
          const res = func(inputText);
          setOutput(res ?? "Execution completed");
          return;
        } catch (err) {
          setOutput("Error: " + err.message);
          return;
        }
      } else {
        setOutput("Language not supported for run");
        return;
      }

      const resp = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!resp.ok) {
        setOutput(`Error: ${resp.status} ${resp.statusText}`);
        return;
      }

      const json = await resp.json();

      if (json.output) setOutput(json.output);
      else setOutput(JSON.stringify(json));
    } catch (e) {
      setOutput("Error: " + e.message);
    }
  };

  return (
    <div className="flex flex-col min-h-screen p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-md font-semibold text-gray-800">{currentFile || "No File"}</h2>
        <div className="flex items-center gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-white text-black px-2 py-1 rounded text-sm"
          >
            <option value="c">C</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="javascript">JavaScript</option>
            <option value="html">HTML</option>
          </select>

          <button
            onClick={toggleTheme}
            className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-sm text-white"
          >
            {editorTheme === "vs-dark" ? "🌞 Light" : "🌙 Dark"}
          </button>

          <button
            onClick={createNewFile}
            className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-white text-sm"
          >
            + New File
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden border rounded mb-4" style={{ minHeight: "400px" }}>
        <MonacoEditor
          language={language}
          theme={editorTheme}
          value={code}
          onChange={onCodeChange}
          onMount={handleEditorDidMount}
          options={{ automaticLayout: true, minimap: { enabled: false } }}
          height="400px"
        />
      </div>

      <div className="mb-4 border rounded p-2 max-h-40 overflow-y-auto">
        {Object.keys(files).length === 0 && <p className="text-gray-500 italic">No files yet</p>}
        {Object.keys(files).map((file) => (
          <div
            key={file}
            className={`flex items-center justify-between text-sm gap-1 mb-1 ${
              file === currentFile ? "bg-gray-200" : ""
            }`}
          >
            <button
              title={file}
              className="text-left px-2 py-1 flex-1 truncate hover:bg-gray-300"
              onClick={() => loadFile(file)}
            >
              {file.length > 10 ? file.slice(0, 8) + "..." : file}
            </button>
            <button className="text-xs bg-blue-400 hover:bg-blue-500 px-1 py-0.5 rounded text-white" onClick={() => renameFile(file)}>
              ✏
            </button>
            <button className="text-xs bg-red-500 hover:bg-red-600 px-1 py-0.5 rounded text-white" onClick={() => deleteFile(file)}>
              🗑
            </button>
            <button className="text-xs bg-yellow-400 hover:bg-yellow-500 px-1 py-0.5 rounded" onClick={() => downloadFile(file)}>
              ⬇
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-4">
        <textarea
          placeholder="Input..."
          className="w-full md:w-1/2 h-24 p-2 border rounded resize-none text-sm"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <textarea
          placeholder="Output..."
          readOnly
          className="w-full h-24 p-2 border rounded bg-gray-200 resize-none text-sm"
          value={output}
        />
      </div>

      <button
        onClick={collectInputsAndRun}
        className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded w-max text-sm"
      >
        ▶ Run Code
      </button>
    </div>
  );
}
