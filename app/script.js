import Swal from "sweetalert2";

// Ask for a file name using SweetAlert
export const askFileName = async (title = "Enter file name", defaultValue = "") => {
  const { value: fileName, isConfirmed } = await Swal.fire({
    title,
    input: "text",
    inputValue: defaultValue,
    inputPlaceholder: "example: hello.js",
    showCancelButton: true,
    confirmButtonText: "Save",
    cancelButtonText: "Cancel",
    inputValidator: (value) => {
      if (!value.trim()) return "File name cannot be empty!";
    },
  });

  return isConfirmed ? fileName.trim() : null;
};

// Detect language based on file extension
export function detectLanguageFromFileName(name) {
  const ext = name.split(".").pop().toLowerCase();
  switch (ext) {
    case "c": return "c";
    case "py": return "python";
    case "java": return "java";
    case "js": return "javascript";
    default: return "plaintext";
  }
}

// Ask for overwrite confirmation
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

// Ask for delete confirmation
export async function confirmDelete(fileName) {
  const { isConfirmed } = await Swal.fire({
    title: `Delete "${fileName}"?`,
    text: "This action cannot be undone.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Delete",
    cancelButtonText: "Cancel",
  });
  return isConfirmed;
}

// Show information alert
export async function showInfo(title, text) {
  await Swal.fire({
    icon: "info",
    title,
    text,
  });
}

// Show error alert
export async function showError(title, text = "") {
  await Swal.fire({
    icon: "error",
    title,
    text,
  });
}

// Show success toast for save
export function showSaveMessage() {
  Swal.fire({
    position: "top-end",
    icon: "success",
    title: "File saved successfully",
    showConfirmButton: false,
    timer: 1500,
    toast: true,
  });
}

// Local storage key
const FILE_STORAGE_KEY = "codecraft_files";

// Get files from localStorage
export function getFiles() {
  if (typeof window === "undefined") return {};
  try {
    const stored = localStorage.getItem(FILE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (e) {
    console.error("Error parsing saved files:", e);
    return {};
  }
}

// Save files to localStorage
export function saveFiles(files) {
  if (typeof window !== "undefined") {
    localStorage.setItem(FILE_STORAGE_KEY, JSON.stringify(files));
  }
}
