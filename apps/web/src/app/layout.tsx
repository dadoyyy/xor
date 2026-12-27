import type { Metadata, Viewport } from "next";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/onest";
import "@/styles/globals.css";
import RegisterSW from "@/components/layout/RegisterSW";
import { FeedbackProvider } from "@/components/ui/Feedback";
import SoundFx from "@/components/layout/SoundFx";

export const metadata: Metadata = {
  title: { default: "xor", template: "xor" },
  description: "Study with your classmates. Turn class PDFs into flashcards and quizzes, compare scores and keep your streak.",
  applicationName: "xor",
  appleWebApp: { capable: true, title: "xor", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#e9e1ff",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Back from Google: play the entrance on this load only, before the first paint. */
const ARRIVE = `try{if(sessionStorage.getItem("xor-arrive")){sessionStorage.removeItem("xor-arrive");if(!/^\\/(login|signup|forgot|onboarding|join)/.test(location.pathname)){var d=document.documentElement;d.dataset.arrive="";setTimeout(function(){delete d.dataset.arrive},2200)}}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: ARRIVE }} /></head>
      <body className="antialiased">
        <FeedbackProvider>{children}</FeedbackProvider>
        <RegisterSW />
        <SoundFx />
      </body>
    </html>
  );
}

