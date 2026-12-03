import { useState, useEffect, useCallback, useRef } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Eye,
  EyeOff,
  History,
  Home,
  Link2,
  Plus,
  Search,
  ShieldCheck,
  Upload,
  UserPlus,
  XCircle,
  BadgeCheck
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { familyService } from "../../services/familyService";
import { useToast } from "../../context/ToastContext";
import {
  formatDate,
  formatDateTime,
  maskSensitiveNumber,
  REQUEST_TYPE_LABELS,
  REQUEST_STATUS_CONFIG,
  MATCH_STATUS_CONFIG,
  FAMILY_FIELD_LABELS
} from "../../utils/formatters";
import { AdminFamilyImportModal } from "./AdminFamilyImportModal";
import { AdminFamilyAuditLogSubtab } from "./AdminFamilyAuditLogSubtab";

const PAGE_SIZE = 15;

export function AdminFamiliesTab({ onStatsUpdate }) {
  const { showToast } = useToast();
  const [subTab, setSubTab] = useState("families");
  const [families, setFamilies] = useState([]);
  const [stats, setStats] = useState({
    total_families: 0,
    total_residents: 0,
    tetap_families: 0,
    kontrak_families: 0,
    pending_requests: 0
  });
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [housingFilter, setHousingFilter] = useState("Semua");
  const [currentPage, setCurrentPage] = useState(1);

  // Accordion state: daftar ID KK yang sedang dibuka tabel anggotanya
  const [expandedIds, setExpandedIds] = useState({});
  const [revealedMap, setRevealedMap] = useState({});
  const [revealingFamilyId, setRevealingFamilyId] = useState(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [quickApprovingId, setQuickApprovingId] = useState(null);

  const revealTimersRef = useRef({});
  useEffect(() => {
    return () => {
      Object.values(revealTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  const onStatsUpdateRef = useRef(onStatsUpdate);
  useEffect(() => {
    onStatsUpdateRef.current = onStatsUpdate;
  }, [onStatsUpdate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Modal Tambah/Edit KK
  const [familyModal, setFamilyModal] = useState(null);
  const [familyForm, setFamilyForm] = useState({});
  const [savingFamily, setSavingFamily] = useState(false);

  // Modal Tambah/Edit Anggota
  const [memberModal, setMemberModal] = useState(null);
  const [memberForm, setMemberForm] = useState({});
  const [savingMember, setSavingMember] = useState(false);

  // Modal Tautkan Akun Warga
  const [linkModalFamily, setLinkModalFamily] = useState(null);
  const [linkIdentifier, setLinkIdentifier] = useState("");
  const [linkMemberId, setLinkMemberId] = useState("");
  const [linking, setLinking] = useState(false);

  // Modal Review Pengajuan Perubahan Warga
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewing, setReviewing] = useState(false);

  // Modal Konfirmasi Hapus KK / Anggota (menggantikan window.confirm)
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deletingTarget, setDeletingTarget] = useState(false);

  const toggleExpand = (familyId) => {
    setExpandedIds((prev) => ({ ...prev, [familyId]: !prev[familyId] }));
  };

  const hideRevealedFamily = (familyId) => {
    if (revealTimersRef.current[familyId]) {
      clearTimeout(revealTimersRef.current[familyId]);
      delete revealTimersRef.current[familyId];
    }
    setRevealedMap((prev) => {
      if (!prev[familyId]) return prev;
      const next = { ...prev };
      delete next[familyId];
      return next;
    });
  };

  const handleToggleRevealFamily = async (familyId) => {
    if (revealedMap[familyId]) {
      hideRevealedFamily(familyId);
      return;
    }

    setRevealingFamilyId(familyId);
    try {
      const res = await familyService.revealFamily(familyId);
      const data = res.data;
      const membersById = {};
      (data.members || []).forEach((m) => {
        membersById[m.id] = m.nik;
      });
      setRevealedMap((prev) => ({
        ...prev,
        [familyId]: {
          kk_number: data.kk_number,
          membersById
        }
      }));

      const ttlMs = (data.expiresInSeconds || 60) * 1000;
      if (revealTimersRef.current[familyId]) {
        clearTimeout(revealTimersRef.current[familyId]);
      }
      revealTimersRef.current[familyId] = setTimeout(() => {
        hideRevealedFamily(familyId);
      }, ttlMs);
    } catch (err) {
      showToast(err.message || "Gagal membuka data No. KK & NIK.", "error");
    } finally {
      setRevealingFamilyId(null);
    }
  };

  const displayId = (val) => {
    if (!val) return "-";
    return String(val).includes("*") ? val : maskSensitiveNumber(val);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [famRes, reqRes] = await Promise.all([
        familyService.getAll({ search: debouncedSearch, housing_status: housingFilter }),
        familyService.getAllRequests()
      ]);
      setFamilies(famRes.data || []);
      if (famRes.stats) {
        setStats(famRes.stats);
        if (onStatsUpdateRef.current) {
          onStatsUpdateRef.current(famRes.stats);
        }
      }
      setRequests(reqRes.data || []);
      setHasLoadedOnce(true);
    } catch (err) {
      showToast(err.message || "Gagal memuat data keluarga RT.", "error");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, housingFilter, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateFamily = () => {
    setFamilyForm({
      kk_number: "",
      head_of_family: "",
      head_nik: "",
      address: "",
      house_number: "",
      phone: "",
      housing_status: "Tetap",
      notes: ""
    });
    setFamilyModal({ mode: "create" });
  };

  const openEditFamily = (fam) => {
    const revealedKk = revealedMap[fam.id]?.kk_number || "";
    setFamilyForm({
      kk_number: revealedKk,
      head_of_family: fam.head_of_family || "",
      address: fam.address || "",
      house_number: fam.house_number || "",
      phone: fam.phone || "",
      housing_status: fam.housing_status || "Tetap",
      notes: fam.notes || ""
    });
    setFamilyModal({ mode: "edit", family: fam });
  };

  const handleSaveFamily = async (e) => {
    e.preventDefault();
    setSavingFamily(true);
    try {
      if (familyModal.mode === "create") {
        await familyService.create(familyForm);
        showToast("Data Kartu Keluarga berhasil ditambahkan.", "success");
      } else {
        await familyService.update(familyModal.family.id, familyForm);
        showToast("Data Kartu Keluarga berhasil diperbarui.", "success");
      }
      setFamilyModal(null);
      loadData();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan data KK.", "error");
    } finally {
      setSavingFamily(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeletingTarget(true);
    try {
      if (deleteConfirm.type === "family") {
        await familyService.remove(deleteConfirm.family.id);
        showToast(`Data KK ${deleteConfirm.family.head_of_family} berhasil dihapus.`, "success");
      } else if (deleteConfirm.type === "member") {
        await familyService.removeMember(deleteConfirm.family.id, deleteConfirm.member.id);
        showToast(`Anggota ${deleteConfirm.member.full_name} berhasil dihapus.`, "success");
      }
      setDeleteConfirm(null);
      loadData();
    } catch (err) {
      showToast(err.message || "Gagal menghapus data.", "error");
    } finally {
      setDeletingTarget(false);
    }
  };

  const openMemberModal = (mode, family, member = null) => {
    if (mode === "create") {
      setMemberForm({
        full_name: "",
        nik: "",
        relation_to_head: "Anak",
        gender: "Laki-laki",
        birth_date: "",
        occupation: "",
        phone: "",
        can_manage_family: false
      });
    } else {
      const revealedNik = revealedMap[family.id]?.membersById?.[member.id] || "";
      setMemberForm({
        full_name: member.full_name || "",
        nik: revealedNik,
        relation_to_head: member.relation_to_head || "Anggota",
        gender: member.gender || "Laki-laki",
        birth_date: member.birth_date ? String(member.birth_date).slice(0, 10) : "",
        occupation: member.occupation || "",
        phone: member.phone || "",
        can_manage_family: Boolean(member.can_manage_family)
      });
    }
    setMemberModal({ mode, family, member });
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    setSavingMember(true);
    try {
      if (memberModal.mode === "create") {
        await familyService.addMember(memberModal.family.id, memberForm);
        showToast("Anggota keluarga ditambahkan.", "success");
      } else {
        await familyService.updateMember(memberModal.family.id, memberModal.member.id, memberForm);
        showToast("Data anggota keluarga diperbarui.", "success");
      }
      setMemberModal(null);
      loadData();
    } catch (err) {
      showToast(err.message || "Gagal menyimpan anggota keluarga.", "error");
    } finally {
      setSavingMember(false);
    }
  };

  const handleTogglePermission = async (familyId, member) => {
    if (member.relation_to_head === "Kepala Keluarga") return;
    try {
      const res = await familyService.updateMemberPermission(
        familyId,
        member.id,
        !member.can_manage_family
      );
      showToast(res.message || "Izin kelola KK diperbarui.", "success");
      loadData();
    } catch (err) {
      showToast(err.message || "Gagal memperbarui izin anggota.", "error");
    }
  };

  const handleLinkUser = async (e) => {
    e.preventDefault();
    if (!linkMemberId) {
      showToast("Pilih anggota keluarga yang akan ditautkan.", "error");
      return;
    }
    setLinking(true);
    try {
      await familyService.linkUser(
        linkModalFamily.id,
        linkIdentifier.trim(),
        linkMemberId ? Number(linkMemberId) : null
      );
      showToast("Akun warga berhasil ditautkan ke KK.", "success");
      setLinkModalFamily(null);
      setLinkIdentifier("");
      setLinkMemberId("");
      loadData();
    } catch (err) {
      showToast(err.message || "Gagal menautkan akun warga.", "error");
    } finally {
      setLinking(false);
    }
  };

  const handleQuickApproveMatched = async (req) => {
    setQuickApprovingId(req.id);
    try {
      await familyService.reviewRequest(req.id, {
        decision: "approved",
        review_note: "Disetujui — Data cocok dengan Master RT."
      });
      showToast(`Pengajuan ${req.requester_name} disetujui dan akun langsung tertaut.`, "success");
      loadData();
    } catch (err) {
      showToast(err.message || "Gagal menyetujui pengajuan.", "error");
    } finally {
      setQuickApprovingId(null);
    }
  };

  const handleReviewDecision = async (decision) => {
    if (!reviewTarget) return;
    if (decision === "rejected" && reviewNote.trim().length < 5) {
      showToast("Tuliskan alasan penolakan minimal 5 karakter.", "error");
      return;
    }
    setReviewing(true);
    try {
      await familyService.reviewRequest(reviewTarget.id, {
        decision,
        review_note: reviewNote.trim()
      });
      showToast(
        decision === "approved"
          ? "Pengajuan disetujui dan data KK diperbarui otomatis."
          : "Pengajuan warga ditolak dengan catatan.",
        "success"
      );
      setReviewTarget(null);
      setReviewNote("");
      loadData();
    } catch (err) {
      showToast(err.message || "Gagal memproses verifikasi.", "error");
    } finally {
      setReviewing(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const totalPages = Math.max(1, Math.ceil(families.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedFamilies = families.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-5">
      {/* Strip Metrik Data KK Datar (Satu Baris — Tanpa Tumpukan KPI Laporan) */}
      <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Total Kepala Keluarga</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{stats.total_families}</div>
        </div>
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Total Jiwa Tercatat</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">
            {stats.total_residents}
          </div>
        </div>
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Warga Tetap / Kontrak</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {stats.tetap_families} / {stats.kontrak_families}
          </div>
        </div>
        <div className="p-4">
          <div className="text-sm font-medium text-slate-600">Menunggu Verifikasi</div>
          <div className="text-2xl font-extrabold text-amber-800 mt-0.5">{pendingCount}</div>
        </div>
      </div>

      {/* Sub-tab & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("families")}
            className={`min-h-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
              subTab === "families"
                ? "bg-emerald-700 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Home className="w-4 h-4" />
            Daftar KK ({families.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("requests")}
            className={`min-h-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
              subTab === "requests"
                ? "bg-emerald-700 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            Verifikasi Pengajuan
            {pendingCount > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-600 text-white text-xs font-bold inline-flex items-center justify-center">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSubTab("audit")}
            className={`min-h-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
              subTab === "audit"
                ? "bg-emerald-700 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <History className="w-4 h-4" />
            Log Aktivitas KK
          </button>
        </div>

        {subTab === "families" && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setImportModalOpen(true)}>
              <Upload className="w-4 h-4" />
              Impor CSV / Excel
            </Button>
            <Button size="sm" onClick={openCreateFamily}>
              <Plus className="w-4 h-4" />
              Tambah KK Baru
            </Button>
          </div>
        )}
      </div>

      {loading && !hasLoadedOnce ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : subTab === "families" ? (
        <div className="space-y-4">
          {/* Pencarian & Filter */}
          <Card className="p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="admin-family-search" className="sr-only">
                Cari data KK
              </label>
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-family-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. KK, NIK, kepala keluarga, alamat, atau nama anggota..."
                className="w-full min-h-11 pl-10 pr-4 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-700"
              />
            </div>
            <select
              value={housingFilter}
              onChange={(e) => {
                setHousingFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status hunian"
              className="min-h-11 px-3.5 py-2 text-base bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-emerald-700"
            >
              <option value="Semua">Semua Status Hunian</option>
              <option value="Tetap">Tetap</option>
              <option value="Kontrak">Kontrak</option>
              <option value="Kos">Kos</option>
              <option value="Menumpang">Menumpang</option>
            </select>
          </Card>

          {pagedFamilies.length === 0 ? (
            <Card className="p-10 text-center text-base text-slate-600">
              Belum ada data Kartu Keluarga yang cocok.
            </Card>
          ) : (
            <>
              {/* Daftar KK Model Accordion (Ringkas & Siap Puluhan hingga Ratusan KK) */}
              <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                {pagedFamilies.map((fam) => {
                  const revealed = revealedMap[fam.id] || null;
                  const isRevealingThis = revealingFamilyId === fam.id;
                  const isExpanded = Boolean(expandedIds[fam.id]);
                  const memberCount = fam.member_count || fam.members?.length || 0;

                  return (
                    <div key={fam.id} className="p-5 sm:p-6 space-y-4">
                      {/* Baris Ringkas Kepala Keluarga */}
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-900">
                              {fam.head_of_family}
                            </h3>
                            <Badge variant={fam.housing_status === "Tetap" ? "success" : "info"}>
                              {fam.housing_status}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700">
                            <span className="font-mono font-semibold text-slate-900">
                              KK: {revealed ? revealed.kk_number : displayId(fam.kk_number)}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span>
                              {fam.address}
                              {fam.house_number ? ` (${fam.house_number})` : ""}
                            </span>
                            {fam.phone && (
                              <>
                                <span className="text-slate-400">·</span>
                                <span>WA: {fam.phone}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant={isExpanded ? "primary" : "secondary"}
                            onClick={() => toggleExpand(fam.id)}
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                            {isExpanded
                              ? `Tutup Anggota (${memberCount})`
                              : `Lihat Anggota (${memberCount})`}
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleRevealFamily(fam.id)}
                            disabled={isRevealingThis}
                          >
                            {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            {isRevealingThis
                              ? "Membuka..."
                              : revealed
                                ? "Samarkan"
                                : "Lihat KK/NIK"}
                          </Button>

                          <Button size="sm" variant="outline" onClick={() => openEditFamily(fam)}>
                            Edit KK
                          </Button>

                          <Button
                            size="sm"
                            variant="danger-outline"
                            onClick={() => setDeleteConfirm({ type: "family", family: fam })}
                          >
                            Hapus
                          </Button>
                        </div>
                      </div>

                      {/* Panel Accordion Daftar Anggota Keluarga */}
                      {isExpanded && (
                        <div className="pt-4 border-t border-slate-200 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900">
                              Anggota Keluarga ({memberCount} Orang)
                            </h4>
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setLinkModalFamily(fam);
                                  setLinkIdentifier("");
                                  setLinkMemberId("");
                                }}
                              >
                                <Link2 className="w-4 h-4" />
                                Tautkan Akun Warga
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => openMemberModal("create", fam)}
                              >
                                <UserPlus className="w-4 h-4" />
                                Tambah Anggota
                              </Button>
                            </div>
                          </div>

                          <div className="overflow-x-auto border border-slate-200 rounded-md">
                            <table className="w-full text-left border-collapse text-sm">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase text-slate-600">
                                  <th className="py-2.5 px-3.5">Nama, NIK &amp; Akun</th>
                                  <th className="py-2.5 px-3.5">Hubungan</th>
                                  <th className="py-2.5 px-3.5">L/P &amp; Tgl Lahir</th>
                                  <th className="py-2.5 px-3.5">Hak Kelola KK</th>
                                  <th className="py-2.5 px-3.5 text-right">Aksi</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200">
                                {(fam.members || []).map((m) => {
                                  const isHead = m.relation_to_head === "Kepala Keluarga";
                                  return (
                                    <tr key={m.id} className="hover:bg-emerald-50/20">
                                      <td className="py-3 px-3.5 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-bold text-slate-900">
                                            {m.full_name}
                                          </span>
                                          {m.user_id && (
                                            <Badge variant="success">
                                              <BadgeCheck className="w-3 h-3" />
                                              Tertaut ({m.linked_user_phone || m.linked_user_email || `#${m.user_id}`})
                                            </Badge>
                                          )}
                                        </div>
                                        {(m.nik || revealed?.membersById?.[m.id]) && (
                                          <div className="font-mono text-sm text-slate-600">
                                            NIK:{" "}
                                            {revealed && revealed.membersById?.[m.id]
                                              ? revealed.membersById[m.id]
                                              : displayId(m.nik)}
                                          </div>
                                        )}
                                      </td>
                                      <td className="py-3 px-3.5 font-medium text-slate-800 whitespace-nowrap">
                                        {m.relation_to_head}
                                      </td>
                                      <td className="py-3 px-3.5 text-slate-700 whitespace-nowrap">
                                        {m.gender || "-"} ·{" "}
                                        {m.birth_date ? formatDate(m.birth_date) : "-"}
                                      </td>
                                      <td className="py-3 px-3.5 whitespace-nowrap">
                                        {isHead ? (
                                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                                            <ShieldCheck className="w-4 h-4" />
                                            Otomatis (Kepala KK)
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => handleTogglePermission(fam.id, m)}
                                            className={`min-h-9 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                                              m.can_manage_family
                                                ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                            }`}
                                          >
                                            <ShieldCheck className="w-3.5 h-3.5" />
                                            {m.can_manage_family
                                              ? "Diizinkan Kelola KK"
                                              : "Hanya Baca & Surat"}
                                          </button>
                                        )}
                                      </td>
                                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                                        <div className="inline-flex items-center gap-3">
                                          <button
                                            type="button"
                                            onClick={() => openMemberModal("edit", fam, m)}
                                            className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
                                          >
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setDeleteConfirm({
                                                type: "member",
                                                family: fam,
                                                member: m
                                              })
                                            }
                                            className="text-sm font-semibold text-rose-700 hover:underline underline-offset-4 cursor-pointer"
                                          >
                                            Hapus
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Pagination Daftar KK */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-sm text-slate-700">
                  <span>
                    Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong> (
                    {families.length} KK)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Sebelumnya
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Berikutnya
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : subTab === "audit" ? (
        <AdminFamilyAuditLogSubtab />
      ) : (
        /* SUB-TAB VERIFIKASI PENGAJUAN PENAUTAN & PERUBAHAN KK DARI WARGA */
        <div className="space-y-4">
          {requests.length === 0 ? (
            <Card className="p-10 text-center text-base text-slate-600">
              Belum ada pengajuan penautan atau perubahan data keluarga dari warga.
            </Card>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {requests.map((req) => {
                const statusMeta =
                  REQUEST_STATUS_CONFIG[req.status] || REQUEST_STATUS_CONFIG.pending;
                const matchMeta = req.match_status ? MATCH_STATUS_CONFIG[req.match_status] : null;
                const isMasterMatched = req.match_status === "matched_master";
                const payload = req.payload || {};

                return (
                  <div
                    key={req.id}
                    className={`p-5 sm:p-6 space-y-4 ${
                      isMasterMatched && req.status === "pending"
                        ? "border-l-4 border-l-emerald-700 bg-emerald-50/20"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {REQUEST_TYPE_LABELS[req.request_type] || req.request_type}
                          </h3>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          {matchMeta && <Badge variant={matchMeta.variant}>{matchMeta.label}</Badge>}
                        </div>
                        <p className="text-sm text-slate-700">
                          Pemohon: <strong className="text-slate-900">{req.requester_name}</strong>{" "}
                          ({req.requester_phone || req.requester_email || "-"}) ·{" "}
                          {formatDateTime(req.created_at)}
                        </p>
                        {req.kk_number && (
                          <p className="text-sm text-slate-600 font-mono">
                            KK Master RT: {displayId(req.kk_number)} ({req.head_of_family})
                          </p>
                        )}
                      </div>

                      {req.status === "pending" && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isMasterMatched && (
                            <Button
                              size="sm"
                              loading={quickApprovingId === req.id}
                              onClick={() => handleQuickApproveMatched(req)}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Setujui Langsung
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant={isMasterMatched ? "outline" : "primary"}
                            onClick={() => {
                              setReviewTarget(req);
                              setReviewNote("");
                            }}
                          >
                            <ClipboardCheck className="w-4 h-4" />
                            {isMasterMatched ? "Tinjau / Tolak" : "Verifikasi"}
                          </Button>
                        </div>
                      )}
                    </div>

                    {isMasterMatched && req.matched_member_name && (
                      <div className="p-3.5 rounded-md border-l-4 border-l-emerald-700 bg-emerald-50/60 text-sm text-slate-900">
                        Cocok dengan anggota Master RT: <strong>{req.matched_member_name}</strong>{" "}
                        ({req.matched_member_relation}) · NIK:{" "}
                        <span className="font-mono">{displayId(req.matched_member_nik)}</span> ·{" "}
                        <strong>
                          {req.matched_member_user_id ? "Sudah tertaut akun" : "Belum tertaut akun"}
                        </strong>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <dl className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
                        <dt className="font-bold text-slate-900 pb-1 border-b border-slate-200">
                          Data yang Diajukan
                        </dt>
                        {Object.entries(payload).map(([k, v]) => {
                          if (!v) return null;
                          const isSensitiveKey = k === "kk_number" || k === "nik";
                          const label = FAMILY_FIELD_LABELS[k] || k.replace(/_/g, " ");
                          return (
                            <div key={k} className="flex justify-between gap-3 pt-1">
                              <span className="text-slate-600">{label}</span>
                              <span
                                className={`font-semibold text-slate-900 text-right ${
                                  isSensitiveKey ? "font-mono" : ""
                                }`}
                              >
                                {isSensitiveKey ? displayId(v) : String(v)}
                              </span>
                            </div>
                          );
                        })}
                      </dl>

                      <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2">
                        <div className="font-bold text-slate-900 pb-1 border-b border-slate-200">
                          Alasan / Keterangan Warga
                        </div>
                        <p className="text-slate-800 leading-relaxed">{req.reason}</p>
                        {req.review_note && (
                          <div className="pt-2 border-t border-slate-200 text-emerald-950">
                            <strong>Catatan Verifikasi ({req.reviewer_name}):</strong>{" "}
                            {req.review_note}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL TAMBAH/EDIT KK */}
      <Modal
        isOpen={Boolean(familyModal)}
        onClose={() => setFamilyModal(null)}
        title={
          familyModal?.mode === "edit"
            ? "Edit Data Kartu Keluarga"
            : "Tambah Data Kartu Keluarga (KK)"
        }
        size="md"
      >
        <form onSubmit={handleSaveFamily} className="space-y-4">
          <Input
            label={
              familyModal?.mode === "edit"
                ? "Nomor KK Baru (Opsional — 16 Digit)"
                : "Nomor KK (16 Digit)"
            }
            inputMode="numeric"
            maxLength={16}
            value={familyForm.kk_number || ""}
            onChange={(e) =>
              setFamilyForm((p) => ({
                ...p,
                kk_number: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
              }))
            }
            placeholder={
              familyModal?.mode === "edit"
                ? `Kosongkan jika tetap (${displayId(familyModal.family?.kk_number)})`
                : "16 digit Nomor KK"
            }
            hint={
              familyModal?.mode === "edit"
                ? "No. KK lama disamarkan. Kosongkan jika tidak mengubah No. KK."
                : undefined
            }
            required={familyModal?.mode === "create"}
          />
          <Input
            label="Nama Kepala Keluarga"
            value={familyForm.head_of_family || ""}
            onChange={(e) => setFamilyForm((p) => ({ ...p, head_of_family: e.target.value }))}
            required
          />
          {familyModal?.mode === "create" && (
            <Input
              label="NIK Kepala Keluarga (16 Digit, Opsional)"
              inputMode="numeric"
              maxLength={16}
              value={familyForm.head_nik || ""}
              onChange={(e) =>
                setFamilyForm((p) => ({
                  ...p,
                  head_nik: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                }))
              }
              placeholder="16 digit NIK"
              hint="Membantu pencocokan otomatis saat warga menautkan akunnya sendiri"
            />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Alamat / Gang"
              value={familyForm.address || ""}
              onChange={(e) => setFamilyForm((p) => ({ ...p, address: e.target.value }))}
              required
            />
            <Input
              label="No. Rumah / Blok"
              value={familyForm.house_number || ""}
              onChange={(e) => setFamilyForm((p) => ({ ...p, house_number: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="No. WhatsApp / HP"
              value={familyForm.phone || ""}
              onChange={(e) => setFamilyForm((p) => ({ ...p, phone: e.target.value }))}
            />
            <Select
              label="Status Hunian"
              value={familyForm.housing_status || "Tetap"}
              onChange={(e) => setFamilyForm((p) => ({ ...p, housing_status: e.target.value }))}
            >
              <option value="Tetap">Tetap</option>
              <option value="Kontrak">Kontrak</option>
              <option value="Kos">Kos</option>
              <option value="Menumpang">Menumpang</option>
            </Select>
          </div>
          <Textarea
            label="Catatan Administrasi (Opsional)"
            rows={2}
            value={familyForm.notes || ""}
            onChange={(e) => setFamilyForm((p) => ({ ...p, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setFamilyModal(null)}>
              Batal
            </Button>
            <Button type="submit" loading={savingFamily}>
              Simpan Data KK
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL TAMBAH/EDIT ANGGOTA */}
      <Modal
        isOpen={Boolean(memberModal)}
        onClose={() => setMemberModal(null)}
        title={memberModal?.mode === "edit" ? "Edit Anggota Keluarga" : "Tambah Anggota Keluarga"}
        subtitle={
          memberModal?.family
            ? `KK ${displayId(memberModal.family.kk_number)} — ${memberModal.family.head_of_family}`
            : ""
        }
        size="md"
      >
        <form onSubmit={handleSaveMember} className="space-y-4">
          <Input
            label="Nama Lengkap"
            value={memberForm.full_name || ""}
            onChange={(e) => setMemberForm((p) => ({ ...p, full_name: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={
                memberModal?.mode === "edit"
                  ? "NIK Baru (Opsional — 16 Digit)"
                  : "NIK (16 Digit, Opsional)"
              }
              inputMode="numeric"
              maxLength={16}
              value={memberForm.nik || ""}
              onChange={(e) =>
                setMemberForm((p) => ({
                  ...p,
                  nik: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                }))
              }
              placeholder={
                memberModal?.mode === "edit" && memberModal?.member?.nik
                  ? `Kosongkan jika tetap (${displayId(memberModal.member.nik)})`
                  : "16 digit NIK"
              }
            />
            <Select
              label="Hubungan Keluarga"
              value={memberForm.relation_to_head || "Anak"}
              onChange={(e) => setMemberForm((p) => ({ ...p, relation_to_head: e.target.value }))}
            >
              <option value="Kepala Keluarga">Kepala Keluarga</option>
              <option value="Istri">Istri</option>
              <option value="Suami">Suami</option>
              <option value="Anak">Anak</option>
              <option value="Orang Tua">Orang Tua</option>
              <option value="Famili Lain">Famili Lain</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Jenis Kelamin"
              value={memberForm.gender || "Laki-laki"}
              onChange={(e) => setMemberForm((p) => ({ ...p, gender: e.target.value }))}
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </Select>
            <Input
              label="Tanggal Lahir"
              type="date"
              value={memberForm.birth_date || ""}
              onChange={(e) => setMemberForm((p) => ({ ...p, birth_date: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Pekerjaan / Status"
              value={memberForm.occupation || ""}
              onChange={(e) => setMemberForm((p) => ({ ...p, occupation: e.target.value }))}
            />
            <Input
              label="No. HP (Opsional)"
              value={memberForm.phone || ""}
              onChange={(e) => setMemberForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          {memberForm.relation_to_head !== "Kepala Keluarga" && (
            <label className="flex items-start gap-3 p-3.5 rounded-md bg-slate-50 border border-slate-200 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(memberForm.can_manage_family)}
                onChange={(e) =>
                  setMemberForm((p) => ({ ...p, can_manage_family: e.target.checked }))
                }
                className="mt-1 w-5 h-5 accent-emerald-700 shrink-0"
              />
              <span>
                <strong className="text-slate-900">Beri Izin Kelola KK</strong> — Izinkan anggota
                ini mengajukan perubahan data induk KK serta tambah/hapus anggota (tetap butuh
                persetujuan Ketua RT).
              </span>
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setMemberModal(null)}>
              Batal
            </Button>
            <Button type="submit" loading={savingMember}>
              Simpan Anggota
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL TAUTKAN AKUN WARGA KE INDIVIDU KK */}
      <Modal
        isOpen={Boolean(linkModalFamily)}
        onClose={() => setLinkModalFamily(null)}
        title="Tautkan Akun Warga ke Anggota KK"
        subtitle={
          linkModalFamily
            ? `KK ${displayId(linkModalFamily.kk_number)} (${linkModalFamily.head_of_family})`
            : ""
        }
        size="sm"
      >
        <form onSubmit={handleLinkUser} className="space-y-4">
          <Input
            label="Nomor WhatsApp atau Email Akun Warga"
            type="text"
            value={linkIdentifier}
            onChange={(e) => setLinkIdentifier(e.target.value)}
            placeholder="0812xxxxxxxx"
            required
          />
          <Select
            label="Pilih Anggota Keluarga"
            value={linkMemberId}
            onChange={(e) => setLinkMemberId(e.target.value)}
            required
          >
            <option value="">-- Pilih Anggota Keluarga --</option>
            {(linkModalFamily?.members || [])
              .filter((m) => !m.user_id)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name} ({m.relation_to_head})
                </option>
              ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setLinkModalFamily(null)}>
              Batal
            </Button>
            <Button
              type="submit"
              loading={linking}
              disabled={(linkModalFamily?.members || []).filter((m) => !m.user_id).length === 0}
            >
              Tautkan Akun
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL VERIFIKASI PENGAJUAN PERUBAHAN WARGA */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Verifikasi Pengajuan Data KK"
        subtitle={
          reviewTarget
            ? `${REQUEST_TYPE_LABELS[reviewTarget.request_type]} — oleh ${reviewTarget.requester_name}`
            : ""
        }
        size="md"
      >
        {reviewTarget && (
          <div className="space-y-4">
            {reviewTarget.match_status === "matched_master" && (
              <div className="p-3.5 rounded-md border-l-4 border-l-emerald-700 bg-emerald-50/60 text-sm text-slate-900">
                <strong>Data Cocok di Master RT:</strong> Cocok dengan anggota{" "}
                <strong>{reviewTarget.matched_member_name}</strong> (
                {reviewTarget.matched_member_relation}).
              </div>
            )}

            <div className="p-4 rounded-md bg-slate-50 border border-slate-200 text-sm space-y-1">
              <div className="font-bold text-slate-900">Keterangan Warga:</div>
              <p className="text-slate-700">{reviewTarget.reason}</p>
            </div>

            <Textarea
              label="Catatan Verifikasi Pengurus RT (Wajib diisi jika menolak)"
              rows={3}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Contoh: Data sudah sesuai fotokopi KK terbaru / Mohon periksa kembali tanggal lahir."
            />

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setReviewTarget(null)}>
                Batal
              </Button>
              <Button
                variant="danger"
                loading={reviewing}
                onClick={() => handleReviewDecision("rejected")}
              >
                <XCircle className="w-4 h-4" />
                Tolak Pengajuan
              </Button>
              <Button loading={reviewing} onClick={() => handleReviewDecision("approved")}>
                <CheckCircle2 className="w-4 h-4" />
                Setujui &amp; Terapkan
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL KONFIRMASI HAPUS KK / ANGGOTA */}
      <Modal
        isOpen={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title={
          deleteConfirm?.type === "family"
            ? "Konfirmasi Hapus Data KK"
            : "Konfirmasi Hapus Anggota Keluarga"
        }
        size="sm"
      >
        {deleteConfirm && (
          <div className="space-y-4">
            <p className="text-base text-slate-700 leading-relaxed">
              {deleteConfirm.type === "family" ? (
                <>
                  Apakah Anda yakin ingin menghapus data KK{" "}
                  <strong className="font-mono text-slate-900">
                    {displayId(deleteConfirm.family.kk_number)}
                  </strong>{" "}
                  atas nama <strong className="text-slate-900">{deleteConfirm.family.head_of_family}</strong>{" "}
                  beserta seluruh anggotanya?
                </>
              ) : (
                <>
                  Apakah Anda yakin ingin menghapus{" "}
                  <strong className="text-slate-900">{deleteConfirm.member?.full_name}</strong> dari
                  daftar anggota keluarga{" "}
                  <strong className="text-slate-900">{deleteConfirm.family.head_of_family}</strong>?
                </>
              )}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
                Batal
              </Button>
              <Button variant="danger" loading={deletingTarget} onClick={handleConfirmDelete}>
                Ya, Hapus Permanen
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL IMPOR MASSAL CSV/EXCEL DATA KK */}
      <AdminFamilyImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImportSuccess={loadData}
      />
    </div>
  );
}
