// client/src/backup.js
// Exportación de respaldos: audio original en ZIP e informe de canciones en PDF.
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { fetchTrackAudio } from "./api/tracks.js";

const safeName = value =>
  String(value ?? "")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90) || "sin-titulo";

const MIME_EXT = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/flac": "flac",
  "audio/ogg": "ogg",
  "audio/aac": "aac",
  "audio/webm": "webm",
  "video/mp4": "m4a",
};

const extensionOf = track =>
  String(track.fileName ?? "")
    .match(/\.([a-z0-9]+)$/i)?.[1]
    ?.toLowerCase() || MIME_EXT[track.mime] || "audio";

const stamp = () => new Date().toISOString().slice(0, 10);

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Descarga las canciones completas, en su formato original, dentro de un ZIP. */
export async function exportAudioZip(tracks, { scope = "lista", onProgress = () => {} } = {}) {
  if (!tracks.length) throw new Error("No hay canciones para respaldar.");
  const zip = new JSZip();
  const used = new Map();

  for (let index = 0; index < tracks.length; index++) {
    const track = tracks[index];
    onProgress(index + 1, tracks.length);
    const blob = await fetchTrackAudio(track.id);
    const base = `${safeName(track.title)} - ${safeName(track.artist)}`;
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    const suffix = seen ? ` (${seen + 1})` : "";
    zip.file(`${String(index + 1).padStart(2, "0")} ${base}${suffix}.${extensionOf(track)}`, blob);
  }

  onProgress(tracks.length, tracks.length);
  const blob = await zip.generateAsync(
    { type: "blob", compression: "STORE" },
    metadata => onProgress(tracks.length, tracks.length, metadata.percent)
  );
  downloadBlob(blob, `listenu-${scope}-${stamp()}.zip`);
}

const formatSize = bytes => {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
};

const formatDuration = seconds => {
  const value = Math.max(0, Math.round(Number(seconds) || 0));
  const minutes = Math.floor(value / 60);
  return `${minutes}:${String(value % 60).padStart(2, "0")}`;
};

/** Descarga un PDF con la ficha completa de cada canción del respaldo. */
export function exportTrackPdf(tracks, { scope = "lista", label = "Lista completa" } = {}) {
  if (!tracks.length) throw new Error("No hay canciones para respaldar.");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const left = 14;
  const width = doc.internal.pageSize.getWidth() - left * 2;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("ListenU - Respaldo de musica", left, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`${label}  |  ${tracks.length} cancion(es)  |  ${stamp()}`, left, 25);

  const totalSize = tracks.reduce((sum, track) => sum + (Number(track.size) || 0), 0);
  const albums = new Set(tracks.map(track => track.album).filter(album => album && album !== "—"));
  const favorites = tracks.filter(track => track.favorite).length;
  doc.text(
    `Tamano total: ${formatSize(totalSize)}  |  Albumes: ${albums.size}  |  Favoritas: ${favorites}`,
    left,
    31
  );

  const columns = [
    { key: "#", title: "#", w: 8 },
    { key: "title", title: "Titulo", w: 42 },
    { key: "artist", title: "Artista", w: 32 },
    { key: "album", title: "Album", w: 28 },
    { key: "duration", title: "Dur.", w: 14 },
    { key: "favorite", title: "Fav.", w: 12 },
    { key: "fileName", title: "Archivo", w: 30 },
    { key: "size", title: "Tamano", w: 16 },
  ];

  let y = 40;
  const drawHeader = () => {
    doc.setFillColor(255, 179, 0);
    doc.setTextColor(29, 29, 29);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    let x = left;
    for (const column of columns) {
      doc.text(column.title, x + 1, y + 4, { maxWidth: column.w - 2 });
      x += column.w;
    }
    doc.setTextColor(29, 29, 29);
    doc.setFont("helvetica", "normal");
    y += 7;
  };
  drawHeader();

  tracks.forEach((track, index) => {
    if (y > 278) {
      doc.addPage();
      y = 16;
      drawHeader();
    }
    const values = {
      "#": String(index + 1),
      title: track.title,
      artist: track.artist,
      album: track.album || "—",
      duration: formatDuration(track.duration),
      favorite: track.favorite ? "Si" : "No",
      fileName: track.fileName || "—",
      size: formatSize(track.size),
    };
    let x = left;
    doc.setFontSize(7.5);
    for (const column of columns) {
      doc.text(String(values[column.key] ?? ""), x + 1, y, { maxWidth: column.w - 2 });
      x += column.w;
    }
    doc.setDrawColor(220, 220, 220);
    doc.line(left, y + 1.6, left + width, y + 1.6);
    y += 5;
  });

  doc.setFontSize(8);
  doc.text(`Generado por ListenU - ${new Date().toLocaleString("es")}`, left, y + 6);
  doc.save(`listenu-${scope}-${stamp()}.pdf`);
}
