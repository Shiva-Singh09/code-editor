import Swal from "sweetalert2";

// SweetAlert2 async wrappers
export async function askFileName(prompt = "Enter file name:", defaultValue = "") {
  const { value } = await Swal.fire({
    title: prompt,
    input: "text",
    inputLabel: "File name",
    inputPlaceholder: "Enter your file name here",
    inputValue: defaultValue,
    showCancelButton: true,
    inputValidator: (value) => (!value ? "File name is required!" : null),
  });
  return value;
}

export async function confirmOverwrite(fileName) {
  const { isConfirmed } = await Swal.fire({
    title: `File "${fileName}" already exists.`,
    text: "Do you want to overwrite it?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, overwrite",
    cancelButtonText: "No",
  });
  return isConfirmed;
}

export async function confirmDelete(fileName) {
  const { isConfirmed } = await Swal.fire({
    title: `Delete "${fileName}"?`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Delete",
    cancelButtonText: "Cancel",
  });
  return isConfirmed;
}

export async function showInfo(title, text) {
  await Swal.fire({
    icon: "info",
    title,
    text,
  });
}

export async function showError(title, text) {
  await Swal.fire({
    icon: "error",
    title,
    text,
  });
}

export function showSaveMessage() {
  Swal.fire({
    position: "top-end",
    icon: "success",
    title: "File saved",
    showConfirmButton: false,
    timer: 1500,
    toast: true,
  });
}

// File storage helpers
const FILE_STORAGE_KEY = "codecraft_files";

export function getFiles() {
  return JSON.parse(localStorage.getItem(FILE_STORAGE_KEY)) || {};
}

export function saveFiles(files) {
  localStorage.setItem(FILE_STORAGE_KEY, JSON.stringify(files));
}

export function detectLanguageFromFileName(name) {
  const ext = name.split(".").pop().toLowerCase();
  if (ext === "c") return "c";
  if (ext === "py") return "python";
  if (ext === "java") return "java";
  if (ext === "html" || ext === "htm") return "html";
  if (ext === "js") return "javascript";
  return "plaintext";
}
