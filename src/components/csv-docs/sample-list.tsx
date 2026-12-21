import { SAMPLE_FILES } from "@/lib/sample-files";

/**
 * Download cards for the sample CSVs.
 * @returns A grid of download links
 */
const SampleList = () => (
  <ul className="grid gap-4 sm:grid-cols-2">
    {SAMPLE_FILES.map((sample) => (
      <li key={sample.file}>
        <a
          className="card-interactive border-border bg-card block h-full rounded-lg border p-4"
          download
          href={`/samples/${sample.file}`}
        >
          <span className="text-foreground block font-semibold">
            {sample.title}
          </span>
          <span className="text-muted-foreground mt-1 block text-sm">
            {sample.description}
          </span>
          <span className="text-primary mt-3 block font-mono text-xs">
            {sample.file}
          </span>
        </a>
      </li>
    ))}
  </ul>
);

SampleList.displayName = "SampleList";

export default SampleList;
