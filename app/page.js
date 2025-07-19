"use client";

import React, { useState, useEffect, useContext, useCallback } from "react";
import MonacoEditor from "@monaco-editor/react";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import Swal from "sweetalert2";

import {
  askFileName,
  showInfo,
  showError,
  detectLanguageFromFileName,
} from "./script";

import { EditorContext } from "./EditorLayout";

export default function Page() {
  const {
    language,
    setLanguage,
    editorTheme,
    files,
    setFiles,
    currentFile,
    setCurrentFile,
    saveCurrentFile, // from context
    setEditorRef,
  } = useContext(EditorContext);

  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");

  // Update code and language when currentFile or files change
  useEffect(() => {
    if (!currentFile) {
      setCode("");
      setLanguage("javascript");
      setOutput("");
      setInput("");
      return;
    }

    const fileContent = files[currentFile] ?? "";
    setCode(fileContent);
    setLanguage(detectLanguageFromFileName(currentFile));
    setOutput("");
    setInput("");
  }, [currentFile, files, setLanguage]);

  // On code change update code state and update files state immutably
  const onCodeChange = (newCode) => {
    setCode(newCode);

    if (currentFile) {
      setFiles((prevFiles) => ({
        ...prevFiles,
        [currentFile]: newCode,
      }));
    }
  };

  // Setup Monaco editor and register Ctrl+S to save file
  const handleEditorDidMount = (editor) => {
    setEditorRef(editor);

    editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,
      async () => {
        await saveCurrentFile();
      }
    );
  };

  // Register global Ctrl+S / Cmd+S shortcut (works even outside editor)
  useEffect(() => {
    const handleGlobalSave = async (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        await saveCurrentFile();
      }
    };

    window.addEventListener("keydown", handleGlobalSave);
    return () => window.removeEventListener("keydown", handleGlobalSave);
  }, [saveCurrentFile]);

// Modified runCode to accept optional prompts to remove from output
const runCode = useCallback(
  async (inputText, promptsToRemove = []) => {
    setInput(inputText);
    setOutput("Running...");

    try {
      const resp = await fetch("/api/runCode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          input: inputText,
          language,
        }),
      });

      const json = await resp.json();

      if (resp.ok && json.output) {
        // Clean output by removing prompt texts
        let cleanedOutput = json.output;
        promptsToRemove.forEach((promptText) => {
          // Escape special regex chars in prompt text
          const escapedPrompt = promptText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const promptRegex = new RegExp(escapedPrompt, "g");
          cleanedOutput = cleanedOutput.replace(promptRegex, "");
        });
        cleanedOutput = cleanedOutput.trim();

        setOutput(cleanedOutput);
      } else {
        setOutput("Error: " + (json.error || "Unknown error"));
        await showError("Execution Error", json.error || "Unknown error");
      }
    } catch (e) {
      setOutput("Error: " + e.message);
      await showError("Execution Error", e.message);
    }
  },
  [code, language]
);

const runCodeInBrowser = useCallback(() => {
  let output = "";
  const originalConsoleLog = console.log;

  try {
    console.log = (...args) => {
      output += args.join(" ") + "\n";
    };

    new Function(code)();

    if (output.trim() === "") {
      output = "Program ran successfully with no output.";
    }
  } catch (error) {
    output = "Error: " + error.message;
  } finally {
    console.log = originalConsoleLog;
  }

  setOutput(output);
}, [code]);



  // Collect inputs from comments like "// input: prompt text"
const collectInputsAndRun = useCallback(async () => {
  if (!currentFile) {
    await showInfo("No File Selected", "Please create or load a file before running code.");
    return;
  }

  if (!code.trim()) {
    await showInfo("Empty Code", "Please write some code before running.");
    return;
  }

  const codeLines = code.split("\n");
  const lang = language.toLowerCase();  // use language from context/state
  const inputPrompts = [];
  let lastPrompt = null;

  if (lang === "javascript") {
    await Swal.fire({
  title: "JavaScript",
  text: "Running JavaScript code in the browser console.",
  toast: true,
  position: "top-end",
  timer: 1500,
  showConfirmButton: false,
  background: "#fff",
  icon: "info"
});

    runCodeInBrowser(); // You handle this separately
    return;
  }

  for (let i = 0; i < codeLines.length; i++) {
    const line = codeLines[i].trim();

    // C/C++
// Detect printf lines — sets lastPrompt to prompt string inside printf
  const printfMatch = line.match(/printf\s*\(\s*["'](.+?)["']\s*\)/);
  if (printfMatch) lastPrompt = printfMatch[1];

  // Detect scanf lines — always push a prompt (lastPrompt if exists, else generic)
  const scanfMatch = line.match(/scanf\s*\(\s*["'].*?["']\s*,\s*&?.*?\)/);
  if (scanfMatch) {
    if (lastPrompt) {
      inputPrompts.push(lastPrompt.trim());
    } else {
      inputPrompts.push(""); // empty prompt for generic input box
    }
    lastPrompt = null;
  }


    // Python
    const inputMatchPython = line.match(/input\s*\(\s*["'](.+?)["']\s*\)/);
    if (inputMatchPython) {
      inputPrompts.push(inputMatchPython[1].trim());
      lastPrompt = null;
    }

    // Java
    const printMatch = line.match(/System\.out\.print(?:ln)?\s*\(\s*["'](.+?)["']\s*\)/);
    if (printMatch) {
      lastPrompt = printMatch[1];
    }

    const scannerMatch = line.match(/scanner\.next(?:Line|Int|Double|Float|Byte|Long|Short|Boolean)?\s*\(\s*\)/i);
    if (scannerMatch && lastPrompt) {
      inputPrompts.push(lastPrompt.trim());
      lastPrompt = null;
    }
  }

  if (inputPrompts.length > 0) {
    const collectedInputs = [];

    for (const promptText of inputPrompts) {
      const { value, isDismissed } = await Swal.fire({
        title: promptText,
        input: "text",
        inputPlaceholder: "Enter here",
        showCancelButton: true,
      });

      if (isDismissed) return;

      collectedInputs.push(value);
    }

    const combinedInput = collectedInputs.join("\n");
    setInput(combinedInput);
    await runCode(combinedInput, inputPrompts);  // Pass prompts to remove here
  } else {
    await runCode(input);
  }
}, [code, currentFile, input, language, runCode, runCodeInBrowser]);





  return (
    <div className="flex flex-col min-h-screen p-4 w-full max-w-full mx-0">
      {/* Editor */}
      <div
        className="flex-1 overflow-hidden border rounded mb-4 w-full"
        style={{ minHeight: "250px", maxHeight: "50vh" }}
      >
        <MonacoEditor
          language={language}
          theme={editorTheme}
          value={code}
          onChange={onCodeChange}
          onMount={handleEditorDidMount}
          options={{ automaticLayout: true, minimap: { enabled: false } }}
          height="100%"
          width="100%"
        />
      </div>

      {/* Input and Output */}
      <div className="md:flex-row my-4">
        <textarea
          placeholder="Input..."
          className=" hidden "
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <h2 className="text-lg font-semibold truncate max-w-full" title="Output">
          Output
        </h2>
        
        <textarea
          key={editorTheme} // to re-render when theme changes
          readOnly
          className={`w-full h-28 p-2 border rounded mt-4 resize-none text-sm placeholder-gray-400 ${
            editorTheme === "vs-dark"
              ? "bg-gray-800 text-white border-gray-700"
              : "bg-gray-100 text-black border-gray-300"
          }`}
          value={output}
          placeholder="Output..."
        />
      </div>

      {/* Run Button */}
      <button
        onClick={collectInputsAndRun}
        className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded w-full md:w-max text-sm"
        type="button"
        disabled={!code || code.trim() === ""}
        title={code && code.trim() !== "" ? "Run Code" : "Write code first"}
      >
        ▶ Run Code
      </button>
            <footer className="w-full bg-black text-green-400 py-6 px-4 mt-10">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">

        {/* Left */}
        <div className="text-center md:text-left text-sm">
          <p>
            © {new Date().getFullYear()} <span className="font-bold">CodeCraft</span>. All rights reserved.
          </p>
        </div>

        {/* Center */}
        <div className="text-center text-sm">
          <p>
            Made with <span className="text-red-400">❤️</span> by{" "}
            <span className="font-semibold underline underline-offset-2 decoration-green-500">Shiva</span>
          </p>
        </div>

        {/* Right (Custom SVG Socials — optional) */}
        <div className="flex gap-4">
          {/* GitHub Icon */}
          <a
            href="https://github.com/Shiva-Singh09"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="hover:text-white transition"
          >
            <svg
              fill="currentColor"
              className="w-5 h-5"
              viewBox="0 0 24 24"
            >
              <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.8 10.9.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.2-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.6 1.1 1.6 1.1 1 .1.9.5 2.1.9.5-.7 1.2-1.1 1.9-1.4-2.6-.3-5.4-1.3-5.4-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.6-1.6.1-3.3 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.2-1.5 3.3-1.2 3.3-1.2.7 1.7.2 3 .1 3.3.8.9 1.2 1.9 1.2 3.2 0 4.5-2.8 5.5-5.5 5.8.9.8 1.3 1.7 1.3 2.9v4.2c0 .3.2.7.8.6a11.5 11.5 0 0 0 7.8-10.9C23.5 5.7 18.3.5 12 .5z" />
            </svg>
          </a>

          {/* LinkedIn Icon */}
          <a
            href="https://linkedin.com/in/shivasingh09114"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="hover:text-white transition"
          >
            <svg
              fill="currentColor"
              className="w-5 h-5"
              viewBox="0 0 24 24"
            >
              <path d="M4.98 3.5C4.98 4.9 3.9 6 2.5 6S0 4.9 0 3.5 1.1 1 2.5 1s2.48 1.1 2.48 2.5zM0 8h5v16H0V8zm7.5 0h4.8v2.2h.1c.7-1.3 2.5-2.7 5.1-2.7 5.4 0 6.4 3.5 6.4 8v8.5h-5V16c0-2.3-.1-5.2-3.2-5.2-3.2 0-3.7 2.5-3.7 5v8H7.5V8z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
    </div>
  );
}
