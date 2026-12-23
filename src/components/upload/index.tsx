"use client";

import { Suspense } from "react";

import Explorer from "@/components/explorer";
import { Skeleton } from "@/components/ui/skeleton";
import { useImportFlow } from "@/lib/use-import-flow";

import ReviewStep from "./review-step";
import UploadStep from "./upload-step";

/** Placeholder while a file is read and checked. */
const ReadingStep = ({ fileName }: { fileName: string }) => (
  <div aria-busy="true" className="space-y-4">
    <p aria-live="polite" className="text-muted-foreground text-sm">
      Reading {fileName}…
    </p>
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

ReadingStep.displayName = "ReadingStep";

/**
 * The import flow on `/explore`: upload, review the columns, import,
 * then explore the dataset.
 * @returns The current step
 */
const ImportFlow = () => {
  const flow = useImportFlow();
  const { step } = flow;

  if (step.kind === "reading") return <ReadingStep fileName={step.fileName} />;
  if (step.kind === "imported") {
    // The explorer reads the URL, so it needs a boundary for prerendering.
    return (
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Explorer dataset={step.dataset} onStartOver={flow.startOver} />
      </Suspense>
    );
  }
  if (step.kind === "review" && flow.validation) {
    return (
      <ReviewStep
        direction={flow.direction}
        onCancel={flow.startOver}
        onDirectionChange={flow.setDirection}
        onImport={flow.importReview}
        onRoleChange={flow.setColumnRole}
        onTitleChange={flow.setTitle}
        review={step.review}
        title={flow.title}
        validation={flow.validation}
      />
    );
  }
  return <UploadStep onFile={flow.readFile} onSample={flow.readSample} />;
};

ImportFlow.displayName = "ImportFlow";

export default ImportFlow;
