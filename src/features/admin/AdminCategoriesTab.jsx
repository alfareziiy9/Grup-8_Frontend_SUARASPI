import { useState } from "react";
import { Lock, Globe, Plus } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";
import { categoryService } from "../../services/categoryService";
import { useToast } from "../../context/ToastContext";

export function AdminCategoriesTab({ categories, onRefresh }) {
  const { showToast } = useToast();
  const [newCategory, setNewCategory] = useState({
    name: "",
    description: "",
    requires_identity: false
  });
  const [addingCat, setAddingCat] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) {
      showToast("Nama kategori wajib diisi.", "error");
      return;
    }
    setAddingCat(true);
    try {
      await categoryService.create({
        name: newCategory.name.trim(),
        description: newCategory.description.trim(),
        requires_identity: newCategory.requires_identity,
        default_visibility: newCategory.requires_identity ? "private" : "public"
      });
      showToast("Kategori baru berhasil ditambahkan.", "success");
      setNewCategory({ name: "", description: "", requires_identity: false });
      onRefresh();
    } catch (err) {
      showToast(err.message || "Gagal menambahkan kategori.", "error");
    } finally {
      setAddingCat(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.remove(deleteTarget.id);
      showToast(`Kategori "${deleteTarget.name}" berhasil dihapus.`, "success");
      setDeleteTarget(null);
      onRefresh();
    } catch (err) {
      showToast(err.message || "Gagal menghapus kategori.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <Card className="lg:col-span-5 p-5 sm:p-6 space-y-5">
        <h2 className="text-lg font-bold text-slate-900">Tambah Kategori Baru</h2>
        <form onSubmit={handleAddCategory} className="space-y-4">
          <Input
            label="Nama Kategori"
            value={newCategory.name}
            onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
            placeholder="Contoh: Drainase & Saluran Air"
            required
          />
          <Textarea
            label="Deskripsi Kategori"
            rows={3}
            value={newCategory.description}
            onChange={(e) => setNewCategory((p) => ({ ...p, description: e.target.value }))}
            placeholder="Cakupan laporan yang masuk ke kategori ini..."
          />
          <label className="flex items-start gap-3 p-3.5 rounded-md bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={newCategory.requires_identity}
              onChange={(e) =>
                setNewCategory((p) => ({ ...p, requires_identity: e.target.checked }))
              }
              className="mt-1 w-5 h-5 accent-emerald-700 shrink-0"
            />
            <span className="text-sm text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Wajib Identitas &amp; Bersifat Privat</strong>{" "}
              (khusus layanan surat pribadi; tidak tampil di daftar publik).
            </span>
          </label>
          <Button type="submit" loading={addingCat} className="w-full">
            <Plus className="w-4 h-4" />
            Simpan Kategori
          </Button>
        </form>
      </Card>

      <Card className="lg:col-span-7 p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Daftar Kategori ({categories.length})
        </h2>
        <div className="divide-y divide-slate-200 border-t border-slate-200">
          {categories.map((cat) => {
            const count = cat.total_report_count ?? cat.report_count ?? 0;
            return (
              <div
                key={cat.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-base">{cat.name}</span>
                    {cat.default_visibility === "private" || cat.requires_identity ? (
                      <Badge variant="warning">
                        <Lock className="w-3 h-3" />
                        Privat · Wajib KK
                      </Badge>
                    ) : (
                      <Badge variant="neutral">
                        <Globe className="w-3 h-3" />
                        Publik · Boleh Anonim
                      </Badge>
                    )}
                    <span className="text-sm text-slate-600">({count} laporan)</span>
                  </div>
                  <p className="text-sm text-slate-600">{cat.description || "-"}</p>
                </div>

                <Button
                  size="sm"
                  variant="danger-outline"
                  onClick={() => setDeleteTarget(cat)}
                  className="shrink-0 self-start sm:self-center"
                >
                  Hapus
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Modal Konfirmasi Hapus Kategori */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Konfirmasi Hapus Kategori"
        size="sm"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-base text-slate-700 leading-relaxed">
              Apakah Anda yakin ingin menghapus kategori{" "}
              <strong className="text-slate-900">{deleteTarget.name}</strong>?
              {(deleteTarget.total_report_count ?? deleteTarget.report_count ?? 0) > 0 && (
                <>
                  {" "}
                  Saat ini terdapat{" "}
                  <strong>
                    {deleteTarget.total_report_count ?? deleteTarget.report_count} laporan
                  </strong>{" "}
                  pada kategori ini.
                </>
              )}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                Batal
              </Button>
              <Button variant="danger" loading={deleting} onClick={handleConfirmDelete}>
                Ya, Hapus Kategori
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
