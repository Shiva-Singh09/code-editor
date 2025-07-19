import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { code, input, language } = await req.json();

    const pistonLangMap = {
      c: "c",
      cpp: "cpp",
      python: "python3",
      java: "java",
      javascript: "javascript",
    };

    const fileExtMap = {
      c: "c",
      cpp: "cpp",
      python: "py",
      java: "java",
      javascript: "js",
    };

    const lang = pistonLangMap[language.toLowerCase()];
    if (!lang) {
      return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
    }

    const fileName = `code.${fileExtMap[language.toLowerCase()] || "txt"}`;

    const response = await fetch("https://emkc.org/api/v2/piston/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: lang,
        version: "*",
        files: [{ name: fileName, content: code }],
        stdin: input,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      return NextResponse.json({ output: data?.run?.output ?? "No output" });
    } else {
      return NextResponse.json({ error: data?.message || "Execution failed" }, { status: 500 });
    }
  } catch (error) {
    return NextResponse.json({ error: error.message || "Something went wrong" }, { status: 500 });
  }
}
