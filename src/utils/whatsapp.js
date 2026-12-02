import { formatDateTime, ACTIVITY_TYPE_CONFIG } from "./formatters";

export const buildReportWhatsAppMessage = (report, profile = {}) => {
  const portalName = profile.portal_name || "SUARASPI";
  const rtLabel = profile.rt_label || "RT 14 RW 13";
  const kelurahan = profile.kelurahan || "Kelurahan Sidotopo Wetan";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const trackUrl = `${origin}/lacak?code=${encodeURIComponent(report.tracking_code || "")}`;

  const latestResponse =
    report.responses && report.responses.length > 0
      ? report.responses[report.responses.length - 1].response
      : null;

  const lines = [
    `📢 *UPDATE ASPIRASI WARGA — ${rtLabel} (${kelurahan})*`,
    ``,
    `🎫 *Kode Tiket:* ${report.tracking_code}`,
    `📌 *Perihal:* ${report.title}`,
    `📂 *Kategori:* ${report.category_name || "Umum"} | *Urgensi:* ${report.urgency || "Sedang"}`,
    `📍 *Lokasi:* ${report.location || "-"}`,
    `📥 *Sumber Laporan:* ${report.source_channel || "Web"}`,
    `📊 *Status Terkini:* *${report.status}*`
  ];

  if (report.assigned_party) {
    lines.push(`🤝 *Pihak Terkait / Penghubung:* ${report.assigned_party}`);
  }

  if (report.final_decision) {
    lines.push(``);
    lines.push(`✅ *KEPUTUSAN AKHIR PENGURUS ${rtLabel.toUpperCase()}:*`);
    lines.push(report.final_decision);
  } else if (latestResponse) {
    lines.push(``);
    lines.push(`💬 *Catatan Tindak Lanjut Terbaru:*`);
    lines.push(latestResponse);
  }

  lines.push(``);
  lines.push(`🔎 *Pantau detail & riwayat lengkap di:*`);
  lines.push(trackUrl);
  lines.push(``);
  lines.push(`_Disampaikan demi transparansi bersama — ${profile.ketua_rt_name || `Pengurus ${rtLabel}`} · Platform ${portalName}_`);

  return lines.join("\n");
};

export const buildActivityWhatsAppMessage = (activity, profile = {}) => {
  const portalName = profile.portal_name || "SUARASPI";
  const rtLabel = profile.rt_label || "RT 14 RW 13";
  const kelurahan = profile.kelurahan || "Kelurahan Sidotopo Wetan";
  const typeLabel = ACTIVITY_TYPE_CONFIG[activity.activity_type]?.label || "Informasi RT";
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const lines = [
    `🗓️ *${typeLabel.toUpperCase()} — ${rtLabel} (${kelurahan})*`,
    ``,
    `📌 *Agenda:* ${activity.title}`,
    `🕒 *Waktu:* ${formatDateTime(activity.event_date)}`,
    `📍 *Tempat:* ${activity.location}`,
    `📊 *Status:* ${activity.status}`,
    ``,
    `📝 *Keterangan:*`,
    activity.description
  ];

  if (activity.minutes_summary) {
    lines.push(``);
    lines.push(`📋 *Ringkasan Hasil / Notulensi:*`);
    lines.push(activity.minutes_summary);
  }

  lines.push(``);
  lines.push(`🌐 Info lengkap: ${origin}/kegiatan`);
  lines.push(`_${profile.ketua_rt_name || `Pengurus ${rtLabel}`} — ${rtLabel} · Platform ${portalName}_`);

  return lines.join("\n");
};

export const openWhatsAppShare = (message) => {
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
};

export const copyTextToClipboard = async (text) => {
  await navigator.clipboard.writeText(text);
};
