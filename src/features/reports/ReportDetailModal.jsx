import { useEffect, useState } from "react";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { ReportDetailContent } from "../../components/reports/ReportDetailContent";
import { reportService } from "../../services/reportService";
import { useToast } from "../../context/ToastContext";

export function ReportDetailModal({
  reportId,
  initialReport = null,
  isOpen,
  onClose,
  onUpvoteSuccess
}) {
  const { showToast } = useToast();
  const [report, setReport] = useState(initialReport);
  const [loading, setLoading] = useState(false);
  const [upvoting, setUpvoting] = useState(false);

  useEffect(() => {
    if (!isOpen || !reportId) return;
    setReport(initialReport);

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await reportService.getById(reportId);
        setReport(res.data);
      } catch (err) {
        showToast(err.message || "Gagal memuat detail laporan.", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [isOpen, reportId, initialReport, showToast]);

  const handleUpvote = async () => {
    if (!report || upvoting || report.visibility === "private") return;
    setUpvoting(true);
    try {
      const res = await reportService.upvote(report.id);
      setReport((prev) => ({ ...prev, upvotes: res.data.upvotes }));
      showToast("Dukungan Anda berhasil ditambahkan.", "success");
      if (onUpvoteSuccess) onUpvoteSuccess(report.id, res.data.upvotes);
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
