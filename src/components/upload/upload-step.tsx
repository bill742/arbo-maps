"use client";

import { Upload } from "lucide-react";
import Link from "next/link";
import { type DragEvent, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { MAX_FILE_BYTES } from "@/lib/csv-format";
import { SAMPLE_FILES } from "@/lib/sample-files";
import { cn } from "@/lib/utils";

interface UploadStepProps {
  onFile: (_file: File) => void;
  onSample: (_file: string) => void;
}

const MAX_SIZE_LABEL = `${MAX_FILE_BYTES / 1024 / 1024} MB`;

/**
 * The first step: drop a CSV file, choose one, or try a sample.
 * @param onFile - Called with the dropped or chosen file
 * @param onSample - Called with a sample's file name
 * @returns The drop zone and the sample buttons
 */
const UploadStep = ({ onFile, onSample }: UploadStepProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  return (
    <div className="space-y-8">
      <div
        className={cn(
          "border-border bg-card rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors",
          dragging && "border-primary bg-accent"
        )}
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDrop={handleDrop}
      >
        <Upload aria-hidden className="text-muted-foreground mx-auto size-8" />
        <p className="text-foreground mt-3 text-lg font-semibold">
          Drop a CSV file here
        </p>
        <p className="text-muted-foreground mt-1 text-sm">
          A CSV or tab-separated file, up to {MAX_SIZE_LABEL}.
        </p>
        <Button className="mt-5" onClick={() => inputRef.current?.click()}>
          Choose a file
        </Button>
        <input
          accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
          aria-label="Choose a CSV file"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onFile(file);
          }}
          ref={inputRef}
          type="file"
        />
      </div>
      <section aria-labelledby="samples-heading">
        <h2
          className="text-foreground text-lg font-semibold"
          id="samples-heading"
        >
          Or try a sample
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          New to the format? Read the{" "}
          <Link className="text-primary underline" href="/docs/csv-format">
            CSV format guide
          </Link>
          .
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLE_FILES.map((sample) => (
            <li key={sample.file}>
              <button
                className="card-interactive border-border bg-card focus-visible:ring-ring/50 block h-full w-full rounded-lg border p-4 text-start outline-none focus-visible:ring-[3px]"
                onClick={() => onSample(sample.file)}
                type="button"
              >
                <span className="text-foreground block font-semibold">
                  {sample.title}
                </span>
                <span className="text-muted-foreground mt-1 block text-sm">
                  {sample.description}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

UploadStep.displayName = "UploadStep";

export default UploadStep;
