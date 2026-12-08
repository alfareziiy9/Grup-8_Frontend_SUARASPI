import { useState, useEffect, useCallback, useRef } from "react";
import {
  Users,
  FileText,
  Bell,
  UserPlus,
  Edit3,
  Lock,
  Globe,
  CheckCheck,
  Link2,
  FileBadge2,
  Eye,
  EyeOff,
  Send,
  Search,
  CalendarDays,
  ArrowRight,
  CheckCircle2,
  Clock,
  Plus,
  Megaphone
} from "lucide-react";
import { motion } from "framer-motion";
import { AgendaCalendar } from "../../components/ui/AgendaCalendar";
import { Reveal, Stagger, StaggerItem } from "../../components/ui/Motion";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";
import { PageLoader, Skeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import { useRtProfile } from "../../context/RtProfileContext";
import { useToast } from "../../context/ToastContext";
import { familyService } from "../../services/familyService";
import { reportService } from "../../services/reportService";
import { notificationService } from "../../services/notificationService";
import {
  formatDate,
  formatDateTime,
  formatKelurahanShort,
  maskSensitiveNumber,
  STATUS_CONFIG,
  REQUEST_TYPE_LABELS,
  REQUEST_STATUS_CONFIG
} from "../../utils/formatters";
import { ReportDetailModal } from "../reports/ReportDetailModal";

export function CitizenPortalPage({ initialTab = "family", navigate }) {
  const { user, isAuthenticated, loadingAuth, refreshNotifications, refreshUser } = useAuth();
  const { profile } = useRtProfile();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState(
    ["family", "reports", "notifications"].includes(initialTab) ? initialTab : "family"
  );
  const [reportVisibilityFilter, setReportVisibilityFilter] = useState("all");

  const [familyData, setFamilyData] = useState(null);
  const [familyAccess, setFamilyAccess] = useState({
    isLinked: false,
    isHeadOfFamily: false,
    canManageFamily: false,
    memberId: null,
    memberName: null,
    memberRelation: null
  });
  const [changeRequests, setChangeRequests] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [revealedFamily, setRevealedFamily] = useState(null);
  const [revealingFamily, setRevealingFamily] = useState(false);
  const revealTimerRef = useRef(null);

  const [reqModal, setReqModal] = useState(null);
  const [reqForm, setReqForm] = useState({});
  const [reqReason, setReqReason] = useState("");
  const [showOptionalNewKk, setShowOptionalNewKk] = useState(false);
  const [submittingReq, setSubmittingReq] = useState(false);

  useEffect(() => {
    return () => {
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    };
  }, []);

  const hideRevealed = useCallback(() => {
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    setRevealedFamily(null);
  }, []);

  const handleToggleReveal = async () => {
    if (revealedFamily) {
      hideRevealed();
      return;
    }

    setRevealingFamily(true);
    try {
      const res = await familyService.revealMyFamily();
      const data = res.data;
      const membersById = {};
      (data.members || []).forEach((m) => {
        membersById[m.id] = { nik: m.nik, revealed: Boolean(m.revealed) };
      });
      setRevealedFamily({
        kk_number: data.kk_number,
        scope: data.scope,
        membersById
      });

      const ttlMs = (data.expiresInSeconds || 60) * 1000;
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      revealTimerRef.current = setTimeout(() => {
        setRevealedFamily(null);
        revealTimerRef.current = null;
      }, ttlMs);
    } catch (err) {
      showToast(err.message || "Gagal membuka tampilan No. KK / NIK.", "error");
    } finally {
      setRevealingFamily(false);
    }
  };

  useEffect(() => {
    if (["family", "reports", "notifications"].includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const loadAllPortalData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [famRes, repRes, notifRes] = await Promise.all([
        familyService.getMyFamily(),
        reportService.getAll({ mine: "true", limit: 50 }),
        notificationService.getAll()
      ]);
      setFamilyData(famRes.data?.family || null);
      setFamilyAccess(
        famRes.data?.access || {
          isLinked: Boolean(famRes.data?.family),
          isHeadOfFamily: false,
          canManageFamily: false,
          memberId: null,
          memberName: null,
          memberRelation: null
        }
      );
      setChangeRequests(famRes.data?.requests || []);
      setMyReports(repRes.data || []);
      setNotifications(notifRes.data || []);
      refreshNotifications();
    } catch (err) {
      showToast(err.message || "Gagal memuat data Portal Warga.", "error");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, refreshNotifications, showToast]);

  useEffect(() => {
    loadAllPortalData();
  }, [loadAllPortalData]);

  if (loadingAuth) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return (
      <div className="app-container py-12 flex justify-center">
        <Card className="max-w-md w-full p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-[#17211c]">
            Masuk untuk Mengakses Portal Warga
          </h1>
          <p className="text-base text-[#5b6a62] leading-relaxed">
            Data Kartu Keluarga (KK), riwayat surat pengantar privat, dan notifikasi keputusan
            Pengurus RT hanya dapat diakses setelah masuk ke akun warga Anda.
          </p>
          <Button size="lg" onClick={() => navigate("login")} className="w-full">
            Masuk / Daftar Akun Warga
          </Button>
        </Card>
      </div>
    );
  }

  const openRequestModal = (mode, member = null) => {
    setReqReason("");
    setShowOptionalNewKk(false);
    if (mode === "link_family") {
      setReqForm({
        kk_number: "",
        nik: "",
        birth_date: "",
        full_name: user?.name || "",
        relation_to_head: "Kepala Keluarga",
        head_of_family: user?.name || "",
        address: user?.dusun || "",
        house_number: "",
        phone: user?.phone || "",
        housing_status: "Tetap"
      });
    } else if (mode === "update_family" && familyData) {
      setReqForm({
        head_of_family: familyData.head_of_family || "",
        address: familyData.address || "",
        house_number: familyData.house_number || "",
        phone: familyData.phone || "",
        housing_status: familyData.housing_status || "Tetap"
      });
    } else if (mode === "add_member") {
      setReqForm({
        full_name: "",
        nik: "",
        relation_to_head: "Anak",
        gender: "Laki-laki",
        birth_date: "",
        occupation: "",
        phone: ""
      });
    } else if (mode === "update_member" && member) {
      setReqForm({
        full_name: member.full_name || "",
        nik: "",
        relation_to_head: member.relation_to_head || "Anggota",
        gender: member.gender || "Laki-laki",
        birth_date: member.birth_date ? String(member.birth_date).slice(0, 10) : "",
        occupation: member.occupation || "",
        phone: member.phone || ""
      });
    } else {
      setReqForm({});
    }
    setReqModal({ mode, member });
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();

    if (reqModal.mode === "link_family") {
      if (!/^\d{16}$/.test(String(reqForm.kk_number || ""))) {
        showToast("Nomor Kartu Keluarga (KK) wajib tepat 16 digit angka.", "error");
        return;
      }
      if (!/^\d{16}$/.test(String(reqForm.nik || ""))) {
        showToast("NIK Anda wajib tepat 16 digit angka.", "error");
        return;
      }
      if (!reqForm.birth_date) {
        showToast("Tanggal lahir wajib diisi untuk verifikasi.", "error");
        return;
      }
    } else if (!reqReason || reqReason.trim().length < 5) {
      showToast("Mohon tuliskan alasan pengajuan perubahan (minimal 5 karakter).", "error");
      return;
    }

    setSubmittingReq(true);
    try {
      const payloadToSend = { ...reqForm };
      if (reqModal.mode === "update_member" && !payloadToSend.nik) {
        delete payloadToSend.nik;
      }
      const res = await familyService.submitChangeRequest({
        request_type: reqModal.mode,
        target_member_id: reqModal.member?.id || null,
        payload: payloadToSend,
        reason:
          reqReason.trim() ||
          "Pengajuan penautan akun warga dengan data Kartu Keluarga RT"
      });
      showToast(
        res.message || "Pengajuan berhasil dikirim. Menunggu verifikasi Pengurus RT.",
        "success"
      );
      setReqModal(null);
      await loadAllPortalData();
      refreshUser();
    } catch (err) {
      showToast(err.message || "Gagal mengirim pengajuan perubahan data KK.", "error");
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      refreshNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      refreshNotifications();
      showToast("Semua notifikasi ditandai sudah dibaca.", "success");
    } catch (err) {
      showToast(err.message || "Gagal memperbarui notifikasi.", "error");
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const hasPendingLink = changeRequests.some(
    (r) => r.request_type === "link_family" && r.status === "pending"
  );
  const filteredMyReports = myReports.filter((r) => {
    if (reportVisibilityFilter === "public") return r.visibility !== "private";
    if (reportVisibilityFilter === "private") return r.visibility === "private";
    return true;
  });

  const kelShort = formatKelurahanShort(profile.kelurahan);
  const hour = new Date().getHours();
  const greeting =
    hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
  const firstName = (user?.name || "Warga").split(" ")[0];
  const doneCount = myReports.filter((r) => r.status === "Selesai").length;
  const procCount = myReports.filter((r) => r.status !== "Selesai" && r.status !== "Ditolak").length;

  const portalTabs = [
    { id: "family", label: "Keluarga", icon: Users },
    { id: "reports", label: "Laporan", icon: FileText, count: myReports.length },
    { id: "notifications", label: "Notifikasi", icon: Bell, badge: unreadCount }
  ];

  return (
    <div className="app-container py-6 sm:py-8 max-w-5xl space-y-6 pb-28 lg:pb-10">
      {/* ===== GREETING + STATUS SUMMARY (satu kartu menonjol) ===== */}
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-brand-700 text-white p-6 sm:p-8">
          <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 left-10 w-56 h-56 rounded-full bg-[#e59f24]/20 blur-2xl" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/70">{greeting}, selamat datang kembali</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">Halo, {firstName} 👋</h1>
              <p className="mt-2 text-white/85 text-base max-w-md leading-relaxed">
                Pantau laporan dan layanan {profile.rt_label} {kelShort} dalam satu tempat yang mudah.
              </p>
              <Button variant="accent" size="lg" className="mt-5" onClick={() => navigate("submit")}>
                <Send className="w-5 h-5" /> Buat Laporan Baru
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
              {[
                { n: myReports.length, label: "Total", Icon: FileText },
                { n: doneCount, label: "Selesai", Icon: CheckCircle2 },
                { n: procCount, label: "Proses", Icon: Clock }
              ].map((s) => {
                const Icon = s.Icon;
                return (
                  <div key={s.label} className="w-[90px] sm:w-24 rounded-2xl bg-white/12 border border-white/15 backdrop-blur-sm p-3.5 text-center">
                    <Icon className="w-5 h-5 mx-auto mb-1.5 text-white/80" />
                    <div className="text-2xl font-extrabold">{s.n}</div>
                    <div className="text-[11px] font-semibold text-white/75 mt-0.5">{s.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Reveal>

      {/* ===== MENU LAYANAN — kartu ikon besar, ramah lansia ===== */}
      <Stagger className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { icon: Send, label: "Lapor Masalah", desc: "Adukan kendala lingkungan", onClick: () => navigate("submit") },
          { icon: Search, label: "Lacak Laporan", desc: "Cek status laporan Anda", onClick: () => navigate("track") },
          { icon: CalendarDays, label: "Agenda & Rapat", desc: "Info kegiatan RT", onClick: () => navigate("activities") },
          { icon: Users, label: "Data Keluarga", desc: "Kelola data KK", onClick: () => setActiveTab("family") }
        ].map((act) => {
          const Icon = act.icon;
          return (
            <StaggerItem key={act.label}>
              <button
                type="button"
                onClick={act.onClick}
                className="lift-on-hover motion-ease group w-full h-full bg-white border border-[#ece7dd] hover:border-[#8fd4bd] rounded-2xl p-4 sm:p-5 text-left flex flex-col gap-3 shadow-soft hover:shadow-soft-md cursor-pointer active:scale-[0.98]"
              >
                <span className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 inline-flex items-center justify-center group-hover:bg-brand-600 group-hover:text-white transition-colors">
                  <Icon className="w-6 h-6" />
                </span>
                <span>
                  <span className="block text-base font-extrabold text-[#17211c] leading-snug">{act.label}</span>
                  <span className="block text-xs text-[#5b6a62] mt-0.5">{act.desc}</span>
                </span>
              </button>
            </StaggerItem>
          );
        })}
      </Stagger>

      {/* ===== AGENDA RT ===== */}
      <Reveal delay={0.05}>
        <AgendaCalendar onOpenAgenda={() => navigate("activities")} />
      </Reveal>

      {/* ===== SEGMENTED TAB CONTROL (pill, sliding indicator) ===== */}
      <div className="bg-white border border-[#ece7dd] rounded-2xl p-1.5 flex items-center gap-1 shadow-soft overflow-x-auto">
        {portalTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`relative flex-1 min-w-max min-h-12 inline-flex items-center justify-center gap-2 px-4 rounded-xl text-sm sm:text-base font-bold transition-colors cursor-pointer ${
                active ? "text-white" : "text-[#5b6a62] hover:text-[#17211c]"
              }`}
            >
              {active && (
                <motion.span layoutId="portal-tab" className="absolute inset-0 rounded-xl bg-brand-600 -z-0" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="relative z-10 inline-flex items-center gap-2">
                <Icon className="w-4 h-4" />
                {t.label}
                {t.count !== undefined && <span className="opacity-70">({t.count})</span>}
                {t.badge > 0 && (
                  <span className={`min-w-5 h-5 px-1.5 rounded-full text-xs font-bold inline-flex items-center justify-center ${active ? "bg-white/25 text-white" : "bg-[#e5484d] text-white"}`}>
                    {t.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : activeTab === "family" ? (
        /* TAB DATA KELUARGA (KK) */
        <div className="space-y-6">
          {!familyData ? (
            <Card className="p-6 sm:p-8 space-y-4">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-xl font-extrabold text-[#17211c]">
                  Tautkan Akun dengan Data Kartu Keluarga (KK)
                </h2>
                <p className="text-base text-[#245449] leading-relaxed">
                  Masukkan <strong>16 digit Nomor KK</strong>, <strong>16 digit NIK</strong>, dan{" "}
                  <strong>Tanggal Lahir</strong> untuk menautkan akun ke data keluarga {profile.rt_label}.
                </p>
                <p className="text-sm text-[#5b6a62] leading-relaxed">
                  Setelah tertaut KK, Anda dapat melihat data keluarga dan mengajukan{" "}
                  <strong>Surat Pengantar Pribadi (Privat)</strong>. Sementara belum tertaut,
                  Anda tetap dapat mengirim <strong>Laporan Lingkungan (Publik)</strong>.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  size="lg"
                  onClick={() => openRequestModal("link_family")}
                  disabled={hasPendingLink}
                >
                  <Link2 className="w-4 h-4" />
                  {hasPendingLink
                    ? "Pengajuan Penautan Sedang Diverifikasi RT"
                    : "Ajukan Penautan Data KK"}
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("submit")}>
                  <Globe className="w-4 h-4" />
                  Kirim Laporan Lingkungan
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-5 sm:p-7 space-y-6">
              {/* Header Keluarga + Aksi Utama */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-[#e6e0d4]">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#17211c]">
                      Keluarga {familyData.head_of_family}
                    </h2>
                    <Badge variant="success">
                      {familyAccess.isHeadOfFamily
                        ? "Kepala Keluarga"
                        : familyAccess.canManageFamily
                          ? `${familyAccess.memberRelation || "Anggota"} · Izin Kelola KK`
                          : familyAccess.memberRelation || "Anggota Keluarga"}
                    </Badge>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 pt-2 text-sm sm:text-base">
                    <div className="flex items-baseline gap-2">
                      <dt className="text-[#5b6a62] shrink-0">No. KK:</dt>
                      <dd className="font-mono font-bold text-[#17211c]">
                        {revealedFamily
                          ? revealedFamily.kk_number
                          : maskSensitiveNumber(familyData.kk_number)}
                      </dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="text-[#5b6a62] shrink-0">Status Hunian:</dt>
                      <dd className="font-semibold text-[#17211c]">{familyData.housing_status}</dd>
                    </div>
                    <div className="flex items-baseline gap-2 sm:col-span-2">
                      <dt className="text-[#5b6a62] shrink-0">Alamat:</dt>
                      <dd className="font-medium text-[#17211c]">
                        {familyData.address}
                        {familyData.house_number ? ` (${familyData.house_number})` : ""}
                      </dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="text-[#5b6a62] shrink-0">Telp / WA:</dt>
                      <dd className="font-medium text-[#17211c]">{familyData.phone || "-"}</dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleToggleReveal}
                    disabled={revealingFamily}
                  >
                    {revealedFamily ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {revealingFamily
                      ? "Membuka..."
                      : revealedFamily
                        ? "Samarkan KK/NIK"
                        : "Lihat No. KK & NIK"}
                  </Button>

                  {familyAccess.canManageFamily ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openRequestModal("update_family")}
                      >
                        <Edit3 className="w-4 h-4" />
                        Ubah Data KK
                      </Button>
                      <Button size="sm" onClick={() => openRequestModal("add_member")}>
                        <UserPlus className="w-4 h-4" />
                        Tambah Anggota
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={() => navigate("submit")}>
                      <FileBadge2 className="w-4 h-4" />
                      Ajukan Surat Pengantar
                    </Button>
                  )}
                </div>
              </div>

              {!familyAccess.canManageFamily && (
                <div className="p-4 rounded-md border-l-4 border-l-[#9aa79e] bg-[#eef8f4] text-sm text-[#245449]">
                  Anda masuk sebagai <strong>{familyAccess.memberRelation || "Anggota Keluarga"}</strong>.
                  Anda dapat melihat daftar anggota KK, mengajukan surat pengantar pribadi, dan mengoreksi data diri sendiri. Perubahan data induk KK hanya dapat diajukan oleh Kepala Keluarga.
                </div>
              )}

              {/* Daftar Anggota Keluarga */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#17211c]">
                    Daftar Anggota Keluarga ({familyData.members?.length || 0} Orang)
                  </h3>
                  <span className="text-sm text-[#5b6a62]">
                    {revealedFamily
                      ? "No. KK & NIK terbuka sementara (otomatis tersamar dalam 60 detik)."
                      : "No. KK & NIK disamarkan demi privasi layar."}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {(familyData.members || []).map((m) => {
                    const isSelf =
                      familyAccess.memberId && Number(m.id) === Number(familyAccess.memberId);
                    const canEditThis = familyAccess.canManageFamily || isSelf;
                    const canDeleteThis = familyAccess.canManageFamily;
                    const mInit = (m.full_name || "?").trim()[0]?.toUpperCase() || "?";
                    const nikDisplay = m.nik
                      ? revealedFamily?.membersById?.[m.id]?.revealed
                        ? revealedFamily.membersById[m.id].nik
                        : maskSensitiveNumber(m.nik)
                      : null;
                    return (
                      <div
                        key={m.id}
                        className="group bg-white border border-[#ece7dd] hover:border-[#8fd4bd] rounded-2xl p-4 flex items-start gap-3.5 shadow-soft motion-ease"
                      >
                        <span className={`w-11 h-11 rounded-full flex items-center justify-center text-base font-extrabold shrink-0 ${isSelf ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700"}`}>
                          {mInit}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-extrabold text-[#17211c]">{m.full_name}</span>
                            <Badge variant="neutral">{m.relation_to_head}</Badge>
                            {isSelf && <Badge variant="success">Akun Anda</Badge>}
                            {!isSelf && m.has_account && <Badge variant="info">Tertaut Akun</Badge>}
                          </div>
                          {nikDisplay && (
                            <div className="text-sm font-mono text-[#5b6a62]">
                              NIK: {nikDisplay}
                              {revealedFamily && !revealedFamily.membersById?.[m.id]?.revealed && (
                                <span className="ml-2 font-sans text-xs">(Terlindung)</span>
                              )}
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#5b6a62]">
                            <span>{m.gender || "-"}</span>
                            <span>{m.birth_date ? formatDate(m.birth_date) : "-"}</span>
                            <span>{m.occupation || "-"}</span>
                            {m.phone && <span>{m.phone}</span>}
                          </div>
                          {(canEditThis || canDeleteThis) && (
                            <div className="flex flex-wrap items-center gap-2 pt-1.5">
                              {canEditThis && (
                                <Button size="sm" variant="outline" onClick={() => openRequestModal("update_member", m)}>
                                  <Edit3 className="w-3.5 h-3.5" /> Ubah
                                </Button>
                              )}
                              {canDeleteThis && (
                                <Button size="sm" variant="danger-outline" onClick={() => openRequestModal("remove_member", m)}>
                                  Ajukan Hapus
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          )}

          {/* Riwayat Pengajuan Perubahan KK — hanya tampil bila ada riwayat */}
          {changeRequests.length > 0 && (
            <Card className="p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-[#17211c]">
                  Riwayat Pengajuan Data KK ({changeRequests.length})
                </h3>
                <p className="text-sm text-[#5b6a62]">
                  Setiap pengajuan akan diterapkan otomatis setelah diverifikasi Pengurus RT.
                </p>
              </div>

              <div className="divide-y divide-[#e6e0d4] border-t border-[#e6e0d4]">
                {changeRequests.map((req) => {
                  const statusMeta =
                    REQUEST_STATUS_CONFIG[req.status] || REQUEST_STATUS_CONFIG.pending;
                  return (
                    <div key={req.id} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-[#17211c]">
                            {REQUEST_TYPE_LABELS[req.request_type] || req.request_type}
                          </span>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </div>
                        <span className="text-sm text-[#5b6a62]">
                          {formatDateTime(req.created_at)}
                        </span>
                      </div>
                      {req.kk_number_input && (
                        <div className="text-sm font-mono text-[#245449]">
                          No. KK: {maskSensitiveNumber(req.kk_number_input)}
                          {req.nik_input ? ` · NIK: ${maskSensitiveNumber(req.nik_input)}` : ""}
                        </div>
                      )}
                      <p className="text-sm sm:text-base text-[#245449]">
                        <strong>Keterangan:</strong> {req.reason}
                      </p>
                      {req.review_note && (
                        <p className="text-sm sm:text-base text-emerald-950 border-l-4 border-emerald-700 bg-emerald-50/50 pl-3.5 py-2">
                          <strong>Catatan Pengurus RT ({req.reviewer_name || "Admin RT"}):</strong>{" "}
                          {req.review_note}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      ) : activeTab === "reports" ? (
        /* TAB LAPORAN SAYA (PUBLIK & PRIVAT) */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: `Semua (${myReports.length})` },
                {
                  id: "public",
                  label: `Laporan Publik (${myReports.filter((r) => r.visibility !== "private").length})`
                },
                {
                  id: "private",
                  label: `Surat Privat (${myReports.filter((r) => r.visibility === "private").length})`
                }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportVisibilityFilter(opt.id)}
                  className={`min-h-10 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                    reportVisibilityFilter === opt.id
                      ? "bg-emerald-700 text-white"
                      : "bg-white border border-[#d8d2c4] text-[#245449] hover:bg-[#eef8f4]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Button size="sm" onClick={() => navigate("submit")} className="lg:hidden">
              Buat Laporan
            </Button>
          </div>

          {filteredMyReports.length === 0 ? (
            <Card className="p-8 text-center space-y-3">
              <p className="text-base text-[#5b6a62]">
                Belum ada laporan atau permohonan surat pada kategori ini.
              </p>
              <div>
                <Button onClick={() => navigate("submit")}>Buat Laporan / Pengajuan Surat</Button>
              </div>
            </Card>
          ) : (
            <div className="bg-white border border-[#e6e0d4] rounded-lg divide-y divide-[#e6e0d4]">
              {filteredMyReports.map((rep) => {
                const statusMeta = STATUS_CONFIG[rep.status] || STATUS_CONFIG.Menunggu;
                return (
                  <article
                    key={rep.id}
                    onClick={() => setSelectedReport(rep)}
                    className="p-5 sm:p-6 hover:bg-emerald-50/30 transition-colors cursor-pointer space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-mono font-bold text-emerald-800">
                          {rep.tracking_code}
                        </span>
                        <span className="text-[#9aa79e]">·</span>
                        <span className="text-[#5b6a62]">{formatDate(rep.created_at)}</span>
                        {rep.visibility === "private" && (
                          <Badge variant="warning">
                            <Lock className="w-3.5 h-3.5" />
                            Surat Privat
                          </Badge>
                        )}
                      </div>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>

                    <h3 className="text-lg font-bold text-[#17211c] leading-snug">{rep.title}</h3>
                    <p className="text-sm sm:text-base text-[#245449] line-clamp-2 leading-relaxed">
                      {rep.description}
                    </p>

                    {rep.final_decision && (
                      <div className="border-l-4 border-emerald-700 bg-emerald-50/40 pl-3.5 py-2 text-sm sm:text-base text-[#1f3a30]">
                        <strong className="text-emerald-950">Keputusan Akhir:</strong>{" "}
                        {rep.final_decision}
                      </div>
                    )}

                    <div className="pt-1">
                      <span className="text-sm font-semibold text-emerald-800">
                        Lihat Detail &amp; Tanggapan →
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* TAB NOTIFIKASI (Daftar Datar Tanpa Kartu-dalam-Kartu) */
        <Card className="overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#e6e0d4] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#17211c]">Pemberitahuan Pengurus RT</h2>
              <p className="text-sm text-[#5b6a62]">
                Pembaruan status laporan, keputusan akhir Ketua RT, dan verifikasi data KK.
              </p>
            </div>
            {unreadCount > 0 && (
              <Button size="sm" variant="outline" onClick={handleMarkAllRead}>
                <CheckCheck className="w-4 h-4" />
                Tandai Semua Dibaca
              </Button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-8 text-center text-base text-[#5b6a62]">
              Belum ada notifikasi baru.
            </div>
          ) : (
            <div className="divide-y divide-[#e6e0d4]">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && handleMarkRead(n.id)}
                  className={`p-5 sm:px-6 flex items-start gap-3.5 transition-colors cursor-pointer ${
                    n.is_read ? "bg-white hover:bg-[#eef8f4]" : "bg-[#eef8f4] hover:bg-brand-100/60"
                  }`}
                >
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${n.is_read ? "bg-[#f3f0e9] text-[#8a978f]" : "bg-brand-600 text-white"}`}>
                    <Megaphone className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-[#17211c] inline-flex items-center gap-2">
                        {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#e5484d]" />}
                        {n.title}
                      </h3>
                      <span className="text-xs text-[#78867d]">{formatDateTime(n.created_at)}</span>
                    </div>
                    <p className="text-sm sm:text-base text-[#245449] leading-relaxed">{n.message}</p>
                    {n.reference_code && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!n.is_read) handleMarkRead(n.id);
                          navigate("track", { code: n.reference_code });
                        }}
                        className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline underline-offset-4 cursor-pointer"
                      >
                        Buka Tiket {n.reference_code} <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ===== BOTTOM NAV (mobile) ===== */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-[#e6e0d4] flex items-stretch justify-around px-2"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navigasi Portal Warga"
      >
        {[
          { id: "family", label: "Keluarga", icon: Users },
          { id: "reports", label: "Laporan", icon: FileText }
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-16 cursor-pointer active:scale-[0.96] motion-ease ${
                active ? "text-brand-600" : "text-[#8a978f]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold">{t.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => navigate("submit")}
          className="flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-16 cursor-pointer active:scale-[0.94] motion-ease"
          aria-label="Buat laporan baru"
        >
          <span className="w-12 h-12 -mt-5 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-soft-md border-4 border-white">
            <Plus className="w-6 h-6" />
          </span>
          <span className="text-[11px] font-bold text-brand-600 -mt-0.5">Lapor</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("track")}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-16 text-[#8a978f] cursor-pointer active:scale-[0.96] motion-ease"
        >
          <Search className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Lacak</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("notifications")}
          className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-16 cursor-pointer active:scale-[0.96] motion-ease ${
            activeTab === "notifications" ? "text-brand-600" : "text-[#8a978f]"
          }`}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1/2 translate-x-3.5 min-w-4 h-4 px-1 rounded-full bg-[#e5484d] text-white text-[10px] font-bold inline-flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
          <span className="text-[11px] font-semibold">Notif</span>
        </button>
      </nav>

      {/* Modal Pengajuan Penautan / Perubahan Data Keluarga */}
      <Modal
        isOpen={Boolean(reqModal)}
        onClose={() => setReqModal(null)}
        title={reqModal ? REQUEST_TYPE_LABELS[reqModal.mode] : "Ajukan Perubahan Data KK"}
        subtitle={
          reqModal?.mode === "link_family"
            ? "Masukkan 16 digit No. KK, 16 digit NIK, dan Tanggal Lahir Anda untuk diverifikasi Pengurus RT"
            : "Perubahan akan diterapkan otomatis setelah diverifikasi Pengurus RT"
        }
        size="md"
      >
        {reqModal && (
          <form onSubmit={handleSubmitRequest} className="space-y-4">
            {reqModal.mode === "link_family" && (
              <>
                <Input
                  label="Nomor Kartu Keluarga (16 Digit)"
                  inputMode="numeric"
                  maxLength={16}
                  value={reqForm.kk_number || ""}
                  onChange={(e) =>
                    setReqForm((p) => ({
                      ...p,
                      kk_number: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                    }))
                  }
                  placeholder="357817xxxxxxxxxx"
                  hint={`${(reqForm.kk_number || "").length}/16 digit angka`}
                  required
                />

                <Input
                  label="NIK Anda (16 Digit)"
                  inputMode="numeric"
                  maxLength={16}
                  value={reqForm.nik || ""}
                  onChange={(e) =>
                    setReqForm((p) => ({
                      ...p,
                      nik: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                    }))
                  }
                  placeholder="357817xxxxxxxxxx"
                  hint={`${(reqForm.nik || "").length}/16 digit angka sesuai KTP/KK`}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Tanggal Lahir"
                    type="date"
                    value={reqForm.birth_date || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, birth_date: e.target.value }))}
                    required
                  />
                  <Select
                    label="Hubungan dalam KK"
                    value={reqForm.relation_to_head || "Kepala Keluarga"}
                    onChange={(e) =>
                      setReqForm((p) => ({ ...p, relation_to_head: e.target.value }))
                    }
                  >
                    <option value="Kepala Keluarga">Kepala Keluarga</option>
                    <option value="Istri">Istri</option>
                    <option value="Suami">Suami</option>
                    <option value="Anak">Anak</option>
                    <option value="Orang Tua">Orang Tua</option>
                    <option value="Famili Lain">Famili Lain</option>
                  </Select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowOptionalNewKk((v) => !v)}
                  className="text-sm font-semibold text-emerald-800 hover:underline underline-offset-4 cursor-pointer"
                >
                  {showOptionalNewKk
                    ? "▾ Sembunyikan detail alamat (untuk KK baru)"
                    : "▸ Isi alamat & nama kepala keluarga (bila KK belum tercatat di RT)"}
                </button>

                {showOptionalNewKk && (
                  <div className="space-y-4 p-4 rounded-lg bg-[#eef8f4] border border-[#e6e0d4]">
                    <Input
                      label="Nama Kepala Keluarga"
                      value={reqForm.head_of_family || ""}
                      onChange={(e) =>
                        setReqForm((p) => ({ ...p, head_of_family: e.target.value }))
                      }
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Alamat / Gang"
                        value={reqForm.address || ""}
                        onChange={(e) => setReqForm((p) => ({ ...p, address: e.target.value }))}
                        placeholder={`Jl. ${formatKelurahanShort(profile.kelurahan)} Gang II`}
                      />
                      <Input
                        label="No. Rumah"
                        value={reqForm.house_number || ""}
                        onChange={(e) =>
                          setReqForm((p) => ({ ...p, house_number: e.target.value }))
                        }
                        placeholder="No. 14"
                      />
                    </div>
                    <Select
                      label="Status Hunian"
                      value={reqForm.housing_status || "Tetap"}
                      onChange={(e) =>
                        setReqForm((p) => ({ ...p, housing_status: e.target.value }))
                      }
                    >
                      <option value="Tetap">Tetap</option>
                      <option value="Kontrak">Kontrak</option>
                      <option value="Kos">Kos</option>
                      <option value="Menumpang">Menumpang</option>
                    </Select>
                  </div>
                )}
              </>
            )}

            {reqModal.mode === "update_family" && (
              <>
                <Input
                  label="Nama Kepala Keluarga"
                  value={reqForm.head_of_family || ""}
                  onChange={(e) => setReqForm((p) => ({ ...p, head_of_family: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Alamat / Gang"
                    value={reqForm.address || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, address: e.target.value }))}
                    required
                  />
                  <Input
                    label="No. Rumah"
                    value={reqForm.house_number || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, house_number: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nomor WA / HP"
                    value={reqForm.phone || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                  <Select
                    label="Status Hunian"
                    value={reqForm.housing_status || "Tetap"}
                    onChange={(e) => setReqForm((p) => ({ ...p, housing_status: e.target.value }))}
                  >
                    <option value="Tetap">Tetap</option>
                    <option value="Kontrak">Kontrak</option>
                    <option value="Kos">Kos</option>
                    <option value="Menumpang">Menumpang</option>
                  </Select>
                </div>
              </>
            )}

            {(reqModal.mode === "add_member" || reqModal.mode === "update_member") && (
              <>
                <Input
                  label="Nama Lengkap Anggota"
                  value={reqForm.full_name || ""}
                  onChange={(e) => setReqForm((p) => ({ ...p, full_name: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={
                      reqModal.mode === "update_member"
                        ? "NIK Baru (Kosongkan jika tetap)"
                        : "NIK (16 Digit, Opsional)"
                    }
                    inputMode="numeric"
                    maxLength={16}
                    value={reqForm.nik || ""}
                    onChange={(e) =>
                      setReqForm((p) => ({
                        ...p,
                        nik: e.target.value.replace(/[^0-9]/g, "").slice(0, 16)
                      }))
                    }
                  />
                  <Select
                    label="Hubungan dalam KK"
                    value={reqForm.relation_to_head || "Anak"}
                    onChange={(e) =>
                      setReqForm((p) => ({ ...p, relation_to_head: e.target.value }))
                    }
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
                    value={reqForm.gender || "Laki-laki"}
                    onChange={(e) => setReqForm((p) => ({ ...p, gender: e.target.value }))}
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </Select>
                  <Input
                    label="Tanggal Lahir"
                    type="date"
                    value={reqForm.birth_date || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, birth_date: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Pekerjaan / Status"
                    value={reqForm.occupation || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, occupation: e.target.value }))}
                    placeholder="Pelajar / Wiraswasta / IRT"
                  />
                  <Input
                    label="No. HP (Opsional)"
                    value={reqForm.phone || ""}
                    onChange={(e) => setReqForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
              </>
            )}

            {reqModal.mode === "remove_member" && reqModal.member && (
              <div className="p-4 rounded-md border-l-4 border-l-rose-700 bg-rose-50/70 text-sm sm:text-base text-rose-950">
                Anda mengajukan penghapusan <strong>{reqModal.member.full_name}</strong> (
                {reqModal.member.relation_to_head}) dari daftar KK. Data baru berubah setelah
                disetujui Pengurus RT.
              </div>
            )}

            <Textarea
              label={
                reqModal.mode === "link_family"
                  ? "Catatan Tambahan untuk Ketua RT (Opsional)"
                  : "Alasan Perubahan"
              }
              rows={2}
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder={
                reqModal.mode === "link_family"
                  ? "Opsional: misal 'Akun atas nama istri/anak dari keluarga Budi Santoso'"
                  : "Contoh: Kelahiran anak baru / pindah domisili / koreksi nomor HP..."
              }
              required={reqModal.mode !== "link_family"}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setReqModal(null)}>
                Batal
              </Button>
              <Button type="submit" loading={submittingReq}>
                Kirim Pengajuan ke RT
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ReportDetailModal
        reportId={selectedReport?.id}
        initialReport={selectedReport}
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
      />
    </div>
  );
}
