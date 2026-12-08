/** Model draf surat dari isian formulir (pratinjau sebelum kirim). Struktur sama dengan model server. */
export function buildDraftLetterModel({ form, profile, user }) {
  const area = [profile.kelurahan, profile.kecamatan, profile.kota].filter(Boolean).join(", ");
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  return {
    issuer: `RUKUN TETANGGA ${profile.rt_label || ""}`.trim(),
    area,
    title: "SURAT PENGANTAR",
    number: "Nomor: akan diterbitkan setelah disetujui",
    opening: "Yang bertanda tangan di bawah ini, Ketua RT, menerangkan bahwa:",
    fields: [
      ["Nama", form.reporter_name || user?.name || "-"],
      ["Alamat", form.location || "-"],
      ["Keperluan", form.letter_type || form.title || "-"]
    ],
    body: form.description || "",
    closing: "Demikian surat pengantar ini dibuat untuk dipergunakan sebagaimana mestinya.",
    place_date: `${profile.kota || ""}, ${today}`.replace(/^, /, ""),
    signer_role: "Ketua RT",
    signer_name: profile.ketua_rt_name || ""
  };
}
