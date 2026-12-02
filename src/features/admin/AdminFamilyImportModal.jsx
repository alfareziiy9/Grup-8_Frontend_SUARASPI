import { useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { familyService } from "../../services/familyService";
import { useToast } from "../../context/ToastContext";
import { formatFileSize } from "../../utils/formatters";

export function AdminFamilyImportModal({ isOpen, onClose, onImportSuccess }) {
  const { showToast } = useToast();
  const [selectedFile, setSelectedFile] = useState(null);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [downloadingFmt, setDownloadingFmt] = useState("");
  const [previewData, setPreviewData] = useState(null);

  const resetState = () => {
    setSelectedFile(null);
    setUpdateExisting(false);
    setPreviewData(null);
    setPreviewLoading(false);
    setCommitting(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const runPreview = async (file, nextUpdateExisting) => {
    if (!file) return;
    setPreviewLoading(true);
    try {
      const res = await familyService.previewImport(file, nextUpdateExisting);
      setPreviewData(res.data);
    } catch (err) {
      setPreviewData(null);
      showToast(err.message || "Gagal memeriksa file impor.", "error");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".csv")) {
      showToast("Format file harus .xlsx (Excel) atau .csv.", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Ukuran file maksimal 5 MB.", "error");
      return;
    }

    setSelectedFile(file);
    await runPreview(file, updateExisting);
  };

  const handleToggleUpdateExisting = async (checked) => {
    setUpdateExisting(checked);
    if (selectedFile) {
      await runPreview(selectedFile, checked);
    }
  };

  const handleDownloadTemplate = async (fmt) => {
    setDownloadingFmt(fmt);
    try {
      await familyService.downloadImportTemplate(fmt);
      showToast(`Template ${fmt.toUpperCase()} berhasil diunduh.`, "success");
    } catch (err) {
      showToast(err.message || "Gagal mengunduh template.", "error");
    } finally {
      setDownloadingFmt("");
    }
  };

  const handleCommit = async () => {
    if (!selectedFile) return;
    setCommitting(true);
    try {
      const res = await familyService.commitImport(selectedFile, updateExisting);
      const c = res.data?.counters || {};
      showToast(
        `Impor berhasil: +${c.new_families || 0} KK baru, +${c.new_members || 0} anggota baru${
          c.updated_members ? `, ${c.updated_members} diperbarui` : ""
        }${c.skipped_members ? `, ${c.skipped_members} duplikat dilewati` : ""}.`,
        "success"
      );
      if (onImportSuccess) onImportSuccess();
      handleClose();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan impor Data KK.", "error");
    } finally {
      setCommitting(false);
    }
  };

  const summary = previewData?.summary || null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Impor Massal Data Kartu Keluarga"
      subtitle="Unggah file Excel atau CSV untuk memasukkan banyak data KK sekaligus"
      size="lg"
    >
      <div className="space-y-6">
        {/* Langkah 1: Unduh Template */}
        <div className="space-y-3 pb-5 border-b border-slate-200">
          <h4 className="text-base font-bold text-slate-900">1. Unduh Template Standar</h4>
          <p className="text-sm text-slate-700 leading-relaxed">
            Gunakan format <strong>1 baris untuk 1 anggota keluarga</strong> (anggota dalam satu KK
            cukup memakai Nomor KK yang sama). Template Excel sudah diformat teks agar 16 digit
            No. KK dan NIK tidak terpotong.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              loading={downloadingFmt === "xlsx"}
              onClick={() => handleDownloadTemplate("xlsx")}
            >
              <Download className="w-4 h-4" />
              Unduh Template Excel (.xlsx)
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={downloadingFmt === "csv"}
              onClick={() => handleDownloadTemplate("csv")}
            >
              <Download className="w-4 h-4" />
              Unduh Template CSV
            </Button>
          </div>
        </div>

        {/* Langkah 2: Pilih File */}
        <div className="space-y-3">
          <h4 className="text-base font-bold text-slate-900">2. Pilih File Data KK</h4>

          {!selectedFile ? (
            <label className="flex flex-col items-center justify-center gap-2 px-4 py-7 rounded-lg border border-dashed border-slate-400 bg-slate-50 hover:border-emerald-700 hover:bg-emerald-50/30 cursor-pointer transition-colors text-center">
              <Upload className="w-6 h-6 text-emerald-700" />
              <div className="text-base font-bold text-slate-900">
                Pilih file Excel (.xlsx) atau CSV (.csv)
              </div>
              <div className="text-sm text-slate-600">
                Maksimal 5 MB · Hingga 2.000 baris · Data diperiksa otomatis sebelum disimpan
              </div>
              <input
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          ) : (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-md bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileSpreadsheet className="w-5 h-5 text-emerald-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {selectedFile.name}
                  </div>
                  <div className="text-sm text-slate-600">{formatFileSize(selectedFile.size)}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setPreviewData(null);
                }}
                className="text-sm font-semibold text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
                Ganti File
              </button>
            </div>
          )}

          <label className="flex items-start gap-3 p-3.5 rounded-md bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={updateExisting}
              onChange={(e) => handleToggleUpdateExisting(e.target.checked)}
              className="mt-1 w-5 h-5 accent-emerald-700 cursor-pointer shrink-0"
            />
            <div className="text-sm space-y-0.5">
              <div className="font-bold text-slate-900">
                Perbarui data lama bila Nomor KK / NIK sudah tercatat
              </div>
              <p className="text-slate-600">
                Jika tidak dicentang (Mode Aman), data yang sudah ada tetap dipertahankan dan
                sistem hanya menambahkan KK serta anggota baru.
              </p>
            </div>
          </label>
        </div>

        {/* Langkah 3: Hasil Pemeriksaan */}
        {previewLoading && (
          <div className="p-5 text-center text-sm font-semibold text-slate-700 bg-slate-50 rounded-md border border-slate-200">
            Memeriksa format kolom, 16 digit Nomor KK &amp; NIK, serta data ganda...
          </div>
        )}

        {summary && !previewLoading && (
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h4 className="text-base font-bold text-slate-900">
              3. Ringkasan Hasil Pemeriksaan ({summary.total_rows} Baris)
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white">
              <div className="p-3.5">
                <div className="text-xs font-semibold text-slate-600">KK Baru</div>
                <div className="text-xl font-extrabold text-emerald-700 mt-0.5">
                  {summary.new_families}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-xs font-semibold text-slate-600">Anggota Baru</div>
                <div className="text-xl font-extrabold text-slate-900 mt-0.5">
                  {summary.new_members}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-xs font-semibold text-slate-600">
                  {updateExisting ? "Diperbarui" : "Dilewati"}
                </div>
                <div className="text-xl font-extrabold text-slate-900 mt-0.5">
                  {updateExisting ? summary.updated_members : summary.skipped_members}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-xs font-semibold text-slate-600">Baris Bermasalah</div>
                <div
                  className={`text-xl font-extrabold mt-0.5 ${
                    summary.error_rows > 0 ? "text-rose-700" : "text-slate-900"
                  }`}
                >
                  {summary.error_rows}
                </div>
              </div>
            </div>

            {previewData.errorRows?.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-rose-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Baris Tidak Valid ({previewData.totalErrors} baris akan dilewati)
                </div>
                <div className="max-h-44 overflow-y-auto bg-white rounded-md border border-rose-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-rose-50 text-rose-900 text-xs font-bold sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Baris</th>
                        <th className="py-2 px-3">Nomor KK</th>
                        <th className="py-2 px-3">Nama</th>
                        <th className="py-2 px-3">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100 text-slate-800">
                      {previewData.errorRows.map((err, i) => (
                        <tr key={`${err.rowNumber}-${i}`}>
                          <td className="py-2 px-3 font-mono font-bold">#{err.rowNumber}</td>
                          <td className="py-2 px-3 font-mono">{err.kk_masked}</td>
                          <td className="py-2 px-3">{err.full_name}</td>
                          <td className="py-2 px-3 text-rose-700">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {previewData.previewFamilies?.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  Pratinjau Kartu Keluarga Siap Disimpan (maks. 50 ditampilkan)
                </div>
                <div className="max-h-52 overflow-y-auto rounded-md border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold text-slate-600 sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Nomor KK</th>
                        <th className="py-2.5 px-3">Kepala Keluarga</th>
                        <th className="py-2.5 px-3">Tindakan</th>
                        <th className="py-2.5 px-3 text-right">Rincian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {previewData.previewFamilies.map((f, idx) => (
                        <tr key={`${f.kk_masked}-${idx}`}>
                          <td className="py-2.5 px-3 font-mono text-slate-800">{f.kk_masked}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900">{f.head_of_family}</div>
                            <div className="text-xs text-slate-600 truncate max-w-[200px]">
                              {f.address}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <Badge
                              variant={
                                f.family_action === "insert"
                                  ? "success"
                                  : f.family_action === "update"
                                    ? "warning"
                                    : "info"
                              }
                            >
                              {f.family_action === "insert"
                                ? "KK Baru"
                                : f.family_action === "update"
                                  ? "Perbarui KK"
                                  : "Gabung ke KK Ada"}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-right text-sm text-slate-700 whitespace-nowrap">
                            {f.new_members > 0 && (
                              <span className="font-bold text-emerald-800">
                                +{f.new_members} baru{" "}
                              </span>
                            )}
                            {f.updated_members > 0 && (
                              <span className="font-bold text-amber-800">
                                · {f.updated_members} ubah{" "}
                              </span>
                            )}
                            {f.skipped_members > 0 && (
                              <span className="text-slate-600">
                                · {f.skipped_members} dilewati
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-200">
          <Button variant="outline" onClick={handleClose}>
            Batal
          </Button>
          <Button
            onClick={handleCommit}
            loading={committing}
            disabled={!selectedFile || previewLoading || !previewData?.canCommit}
          >
            <Upload className="w-4 h-4" />
            Simpan Impor Data KK
          </Button>
        </div>
      </div>
    </Modal>
  );
}
