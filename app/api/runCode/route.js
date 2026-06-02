import { NextResponse } from "next/server";

const pistonLangMap = {
  c: "c",
  cpp: "cpp",
  python: "python3",
  java: "java",
  javascript: "javascript",
};

const judge0LangMap = {
  c: 50,
  cpp: 54,
  python: 71,
  java: 62,
  javascript: 63,
};

const fileExtMap = {
  c: "c",
  cpp: "cpp",
  python: "py",
  java: "java",
  javascript: "js",
};

export async function POST(req) {
  try {
    const { code, input, language } = await req.json();
    const normalizedLanguage = language.toLowerCase();

    const pistonLang = pistonLangMap[normalizedLanguage];
    const fileExt = fileExtMap[normalizedLanguage];

    if (!pistonLang || !fileExt) {
      return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
    }

    const executorBackend = process.env.CODE_EXECUTOR_BACKEND?.toLowerCase() || "judge0";
    const executorUrl = process.env.CODE_EXECUTOR_URL?.trim();
    const fallbackExecutorUrl = executorBackend === "piston"
      ? "https://emkc.org/api/v2/piston/execute"
      : "https://ce.judge0.com/submissions?base64_encoded=false&wait=true";
    const url = executorUrl || fallbackExecutorUrl;

    let body;
    let headers = { "Content-Type": "application/json" };

    if (executorBackend === "piston") {
      body = JSON.stringify({
        language: pistonLang,
        version: "*",
        files: [{ name: `code.${fileExt}`, content: code }],
        stdin: input,
      });
    } else {
      const judge0Lang = judge0LangMap[normalizedLanguage];
      if (!judge0Lang) {
        return NextResponse.json({ error: "Unsupported language for Judge0" }, { status: 400 });
      }

      body = JSON.stringify({
        source_code: code,
        language_id: judge0Lang,
        stdin: input,
        redirect_stderr_to_stdout: true,
      });
    }

    const response = await fetch(url, {
      method: "POST",
      headers,
      body,
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ error: data?.message || data?.stderr || data?.compile_output || "Execution failed" }, { status: 500 });
    }

    const output = executorBackend === "piston"
      ? data?.run?.output ?? "No output"
      : data?.stdout ?? data?.stderr ?? data?.compile_output ?? "No output";

    return NextResponse.json({ output });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message || "Something went wrong" }, { status: 500 });
  }
}
