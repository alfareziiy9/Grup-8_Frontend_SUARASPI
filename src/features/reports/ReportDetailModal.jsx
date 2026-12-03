import { useEffect, useState } from "react";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { ReportDetailContent } from "../../components/reports/ReportDetailContent";
import { reportService } from "../../services/reportService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

export function ReportDetailModal({
  reportId,
  initialReport = null,
  isOpen,
  onClose,
  onUpvoteSuccess,
  onRequireLogin
}) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [report, setReport] = useState(initialReport);
  const [loading, setLoading] = useState(false);
  const [upvoting, setUpvoting] = useState(false);

  useEffect(() => {
    if (!isOpen || !reportId) return;
    let cancelled = false;
    setReport(initialReport);

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await reportService.getById(reportId);
        if (!cancelled) setReport(res.data);
      } catch (err) {
        if (!cancelled) showToast(err.message || "Gagal memuat detail laporan.", "error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [isOpen, reportId, initialReport, showToast]);

  const handleUpvote = async () => {
    if (!report || upvoting || report.visibility === "private") return;
    if (!isAuthenticated) {
      showToast("Silakan login terlebih dahulu untuk mendukung aspirasi.", "info");
      onRequireLogin?.();
      return;
    }
    setUpvoting(true);
    try {
      const res = await reportService.upvote(report.id);
      const nextUpvotes = res.data.upvotes;
      const nextUpvoted = Boolean(res.data.upvoted);
      setReport((prev) => ({
        ...prev,
        upvotes: nextUpvotes,
        upvoted_by_me: nextUpvoted
      }));
      showToast(
        nextUpvoted ? "Dukungan aspirasi tercatat." : "Dukungan aspirasi dibatalkan.",
        "success"
      );
      if (onUpvoteSuccess) onUpvoteSuccess(report.id, nextUpvotes, nextUpvoted);
    } catch (err) {
      showToast(err.message || "Gagal memberikan dukungan.", "error");
    } finally {
      setUpvoting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={report?.title || "Detail Laporan Warga"}
      size="lg"
    >
      {loading && !report ? (
        <div className="space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <ReportDetailContent
          report={report}
          loadingResponses={loading}
          mode="modal"
          onUpvote={handleUpvote}
          upvoting={upvoting}
        />
      )}
    </Modal>
  );
}
