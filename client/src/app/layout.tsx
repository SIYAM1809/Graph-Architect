import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Graph Architect | Collaborative system design",
  description:
    "Collaborative living diagram editor. Design architecture and write code simultaneously.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className="h-full antialiased dark"
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('ga.theme')==='light')document.documentElement.dataset.theme='light'}catch{}",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#020617] text-slate-50">
        {children}
      </body>
    </html>
  );
}
