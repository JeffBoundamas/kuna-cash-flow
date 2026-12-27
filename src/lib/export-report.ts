import { reportFilename, type ReportData } from "@/lib/report-data";
import regularUrl from "@/assets/fonts/barlow-regular.ttf?url";
import semiboldUrl from "@/assets/fonts/barlow-semibold.ttf?url";
import condensedUrl from "@/assets/fonts/barlow-condensed-semibold.ttf?url";
import logoUrl from "@/assets/logo-rapport.png?url";

const bytes = async (url: string): Promise<Uint8Array> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Fichier du rapport introuvable");
  return new Uint8Array(await res.arrayBuffer());
};

/** Fabrique le fichier ; l'outil PDF n'est chargé qu'à ce moment. */
export const reportFile = async (data: ReportData): Promise<File> => {
  const [{ buildReportPdf }, regular, semibold, condensed, logo] = await Promise.all([
    import("@/lib/report-pdf"),
    bytes(regularUrl),
    bytes(semiboldUrl),
    bytes(condensedUrl),
    bytes(logoUrl),
  ]);
  const pdf = await buildReportPdf(data, { regular, semibold, condensed, logo });
  return new File([pdf as BlobPart], reportFilename(data.period), { type: "application/pdf" });
};

const download = (file: File) => {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/** Sur téléphone, ouvre le partage (WhatsApp, Fichiers, e-mail) ; sinon télécharge. « retry » : il faut un nouvel appui. */
export const deliver = async (file: File): Promise<"done" | "retry"> => {
  const phone = window.matchMedia("(pointer: coarse)").matches;
  if (!phone || !navigator.canShare?.({ files: [file] })) {
    download(file);
    return "done";
  }
  try {
    await navigator.share({ files: [file] });
    return "done";
  } catch (e) {
    const name = (e as DOMException)?.name;
    if (name === "AbortError") return "done";
    if (name === "NotAllowedError") return "retry";
    download(file);
    return "done";
  }
};
