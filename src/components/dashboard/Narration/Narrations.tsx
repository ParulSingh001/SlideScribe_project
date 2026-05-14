import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  LoaderCircleIcon,
  MessageCircleQuestionIcon,
  ScrollIcon,
  ScrollText,
  X,
} from "lucide-react";
import React, { useState } from "react";
import Markdown from "react-markdown";
import rehypeRaw from "rehype-raw";
type Props = {
  slideNarrations: string[];
  error: string | null;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  retry: () => void;
  changeTab: React.Dispatch<React.SetStateAction<string>>;
  isGenerating:boolean;
  currentSlide?: number;
};

function ReadAloudButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);

  const cleanMarkdown = (raw: string) =>
    raw
      .replace(/#{1,6}\s*/g, "")   // headings
      .replace(/\*\*(.*?)\*\*/g, "$1") // bold
      .replace(/\*(.*?)\*/g, "$1")     // italic
      .replace(/__(.*?)__/g, "$1")     // bold underscore
      .replace(/_(.*?)_/g, "$1")       // italic underscore
      .replace(/`{1,3}[^`]*`{1,3}/g, "") // inline/block code
      .replace(/~~(.*?)~~/g, "$1")    // strikethrough
      .replace(/^\s*[-*+]\s+/gm, "")  // unordered list bullets
      .replace(/^\s*\d+\.\s+/gm, "")  // ordered list numbers
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links -> label only
      .replace(/\n{2,}/g, ". ")       // paragraph breaks to pause
      .replace(/\n/g, " ")
      .trim();

  const handleClick = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const cleaned = cleanMarkdown(text);
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.rate = 0.9;
    utterance.pitch = 1.0;

    // Detect language from the dominant Unicode script in the text
    const detectLangPrefix = (s: string): string => {
      const counts: Record<string, number> = {};
      for (const ch of s) {
        const cp = ch.codePointAt(0) ?? 0;
        let script = "en";
        if (cp >= 0x0900 && cp <= 0x097F) script = "hi";       // Devanagari (Hindi)
        else if (cp >= 0x0600 && cp <= 0x06FF) script = "ar";  // Arabic
        else if (cp >= 0x4E00 && cp <= 0x9FFF) script = "zh";  // CJK Chinese
        else if (cp >= 0x3040 && cp <= 0x30FF) script = "ja";  // Hiragana/Katakana
        else if (cp >= 0xAC00 && cp <= 0xD7AF) script = "ko";  // Hangul Korean
        else if (cp >= 0x0400 && cp <= 0x04FF) script = "ru";  // Cyrillic
        else if (cp >= 0x0370 && cp <= 0x03FF) script = "el";  // Greek
        else if (cp >= 0x0E00 && cp <= 0x0E7F) script = "th";  // Thai
        else if (cp >= 0x0A80 && cp <= 0x0AFF) script = "gu";  // Gujarati
        else if (cp >= 0x0B80 && cp <= 0x0BFF) script = "ta";  // Tamil
        counts[script] = (counts[script] ?? 0) + 1;
      }
      // Return the script with most character hits; if "en" dominates, keep it
      return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "en";
    };

    const langPrefix = detectLangPrefix(cleaned);
    const voices = window.speechSynthesis.getVoices();

    // Pick the best voice: first a Google voice in detected lang, then any matching lang
    const picked =
      voices.find((v) => v.name.toLowerCase().includes("google") && v.lang.startsWith(langPrefix)) ??
      voices.find((v) => v.lang.startsWith(langPrefix)) ??
      voices.find((v) => v.lang.startsWith("en")) ?? // ultimate fallback
      null;

    if (picked) utterance.voice = picked;

    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  return (
    <button
      onClick={handleClick}
      className="mt-2 flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-border bg-secondary hover:bg-secondary/80 transition-colors text-muted-foreground"
    >
      {speaking ? (
        <>
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          Stop
        </>
      ) : (
        <>
          <span>🔊</span>
          Read Aloud
        </>
      )}
    </button>
  );
}

function Narrations({
  slideNarrations,
  retry,
  error,
  setError,
  changeTab,
  isGenerating,
  currentSlide,
}: Props) {
  const onRetry = () => {
    retry();
    setError(null);
  };

  return (
    <>
      <div className="h-full">
        {(slideNarrations.length > 0 || isGenerating)? (
          <div className="h-full overflow-y-auto">
            <div className="space-y-4">
              {slideNarrations[currentSlide || 0] && (
                <Card className="dark:bg-secondary shadow-sm p-2">
                  <CardContent className="max-w-none prose prose-headings:text-card-foreground text-card-foreground">
                    <Markdown rehypePlugins={[rehypeRaw]} className={"text-card-foreground"}>
                      {slideNarrations[currentSlide || 0].replace("<br>", "\n")}
                    </Markdown>
                    <ReadAloudButton text={slideNarrations[currentSlide || 0]} />
                  </CardContent>
                </Card>
              )}
            </div>
            {isGenerating && <div className="h-full p-6 flex items-center justify-center">
              <LoaderCircleIcon className="animate-spin"/>
            </div>}
          </div>
        ) : error ? (
          <div className="flex flex-col justify-center bg-background rounded-lg p-6 h-full w-full">
            <div>
              <div className="my-6 flex justify-center">
                <div className="my-6 p-6 relative flex items-center justify-center rounded-full bg-red-400/70 dark:bg-red-500/70">
                  <ScrollIcon className="size-20 " />
                  <X className="ml-1 mb-1 absolute size-6 bg-red-500 dark:mix-blend-ligthen rounded-full p-1 text-white " />
                </div>
              </div>
              <div className="my-6 px-5 flex flex-col items-center">
                <div className="text-red-500 font-semibold text-center">
                  <X className="inline align-middle size-5 mr-2" />
                  <span className="align-top text-lg">
                    Unable to Generate Narrations
                  </span>
                </div>
                <div className=" my-4">
                  <p className="text-gray-500 text-center leading-tight">
                    We couldn&lsquo;t generate the narration at this time. This
                    might be due to a temporary issue. Please try again in a few
                    moments.
                  </p>
                </div>
                <Button
                  variant={"outline"}
                  className="border-cyan"
                  onClick={onRetry}
                >
                  Retry
                </Button>
              </div>
            </div>
          </div>
        ) : (
          
          <div className="flex flex-col justify-center gap-2 bg-background rounded-lg p-6 h-full">
            
            <div className="my-6 flex justify-center">
              <div className="p-6 relative items-center justify-center rounded-full bg-muted-foreground/30 dark:bg-muted-foreground">
                <ScrollText className="size-20 text-slate-800" />
                <MessageCircleQuestionIcon className="absolute top-1/4 right-2 size-7 text-slate-800" />
              </div>
            </div>
            <div className="my-5 px-5 flex flex-col items-center">
              <div className="text-foreground font-semibold text-center">
                <span className="align-top text-lg font-bold">
                  No Narrations Available
                </span>
              </div>
              <div className=" my-4">
                <p className="text-muted-foreground text-center leading-tight">
                  No narrations were generated for this presentation.
                </p>
                <p className="mt-4 text-foreground text-center font-semibold">
                  Would you like to Generate?
                </p>
              </div>
              <Button
                variant={"outline"}
                className="font-semibold text-lg  transition-colors"
                onClick={() => changeTab("prompt")}
              >
                Generate
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default Narrations;
