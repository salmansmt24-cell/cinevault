export type DownloadProvider = "youtube" | "google_drive" | "mega" | "direct";

export const DOWNLOAD_QUALITY_OPTIONS = [
  { value: "360p", label: "360p" },
  { value: "480p", label: "480p" },
  { value: "720p", label: "720p (HD)" },
  { value: "1080p", label: "1080p (Full HD)" },
  { value: "1440p", label: "1440p (2K)" },
  { value: "2160p", label: "2160p (4K)" },
  { value: "4320p", label: "4320p (8K)" },
  { value: "Original", label: "Original" },
  { value: "Audio", label: "Audio only" },
  { value: "Other", label: "Other" },
] as const;

export function resolveDownloadSource(input: string) {
  const source = new URL(input);
  if (source.protocol !== "http:" && source.protocol !== "https:") {
    throw new Error("Only HTTP(S) links are supported.");
  }

  const host = source.hostname.toLowerCase().replace(/^www\./, "");

  if (host === "youtu.be" || host === "youtube.com" || host.endsWith(".youtube.com")) {
    let id = source.searchParams.get("v");
    if (!id && host === "youtu.be") {
      id = source.pathname.split("/").filter(Boolean)[0] || null;
    }
    if (!id && /^\/(shorts|embed|live)\//.test(source.pathname)) {
      id = source.pathname.split("/")[2] || null;
    }
    if (id) {
      return {
        provider: "youtube" as const,
        url: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
        action: "Watch on YouTube",
        downloadable: false,
      };
    }
  }

  if (host === "drive.google.com" || host === "docs.google.com") {
    const match =
      source.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
      source.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/) ||
      source.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/) ||
      source.pathname.match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/);
    const id = match?.[1] || source.searchParams.get("id");
    if (id) {
      return {
        provider: "google_drive" as const,
        url: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`,
        action: "Download from Google Drive",
        downloadable: true,
      };
    }
  }

  if (host === "mega.nz" || host === "mega.co.nz" || host.endsWith(".mega.nz")) {
    return {
      provider: "mega" as const,
      url: source.toString(),
      action: "Download from MEGA",
      downloadable: true,
    };
  }

  return {
    provider: "direct" as const,
    url: source.toString(),
    action: "Download file",
    downloadable: true,
  };
}
