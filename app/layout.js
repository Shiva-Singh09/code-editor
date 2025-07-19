import EditorLayout from "./EditorLayout";

export const metadata = {
  title: "CodeCraft - Online Code Editor",
  description: "Write, save, and run code snippets online in multiple languages.",
  keywords: "code editor, online code, programming, javascript, python, java, c",
  author: "Shiva Singh",
  icons: {
    icon: "/favicon.png", // Add your favicon file in public folder
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily:
            'var(--font-geist-sans), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif',
          background:
            "linear-gradient(135deg, #0f2027, #203a43, #2c5364)", // subtle blue-gray gradient
          minHeight: "100vh",
          margin: 0,
          color: "#e0e0e0",
          transition: "background-color 0.3s ease",
        }}
      >
        <EditorLayout>{children}</EditorLayout>
      </body>
    </html>
  );
}
