import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { getAuditLogById, getAuditLogs } from "../api/auditApi";
import type {
  AuditLogItem,
  AuditLogPagination,
  AuditLogQueryParams,
} from "../types/audit";
import { useAuth } from "../context/AuthContext";

export default function AuditLogs() {
  const { user, loading: authLoading } = useAuth();

  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [pagination, setPagination] = useState<AuditLogPagination>({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter form inputs
  const [userIdInput, setUserIdInput] = useState("");
  const [targetIdInput, setTargetIdInput] = useState("");
  const [actionInput, setActionInput] = useState("");
  const [targetTableInput, setTargetTableInput] = useState("");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [pageSizeInput, setPageSizeInput] = useState(20);

  // Active applied filters
  const [appliedFilters, setAppliedFilters] = useState<AuditLogQueryParams>({
    page: 1,
    pageSize: 20,
  });

  // Detail modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [selectedDetail, setSelectedDetail] = useState<AuditLogItem | null>(null);

  useEffect(() => {
    if (authLoading || !user || user.role !== "admin") {
      setLoading(false);
      return;
    }

    let isCancelled = false;

    const fetchLogs = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getAuditLogs(appliedFilters);
        if (!isCancelled) {
          setItems(res.data.items || []);
          setPagination(res.data.pagination);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          let msg = "Gagal memuat data audit log.";
          if (axios.isAxiosError(err)) {
            const resp = err.response?.data;
            if (Array.isArray(resp?.errors) && resp.errors.length > 0) {
              msg = resp.errors
                .map((e: { field?: string; message?: string }) =>
                  e.field ? `${e.field}: ${e.message}` : e.message
                )
                .join(" | ");
            } else if (resp?.message) {
              msg = resp.message;
            }
          }
          setError(msg);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchLogs();
    return () => {
      isCancelled = true;
    };
  }, [authLoading, user, appliedFilters]);

  const handleApplyFilter = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const parsedUserId = userIdInput.trim() ? Number(userIdInput.trim()) : undefined;
    const parsedTargetId = targetIdInput.trim()
      ? Number(targetIdInput.trim())
      : undefined;

    if (
      parsedUserId !== undefined &&
      (!Number.isInteger(parsedUserId) || parsedUserId <= 0)
    ) {
      setError("userId harus berupa bilangan bulat positif.");
      return;
    }
    if (
      parsedTargetId !== undefined &&
      (!Number.isInteger(parsedTargetId) || parsedTargetId <= 0)
    ) {
      setError("targetId harus berupa bilangan bulat positif.");
      return;
    }
    if (fromInput && toInput && fromInput > toInput) {
      setError("Tanggal 'from' tidak boleh lebih besar dari tanggal 'to'.");
      return;
    }

    setAppliedFilters({
      page: 1,
      pageSize: pageSizeInput,
      userId: parsedUserId,
      targetId: parsedTargetId,
      action: actionInput.trim() || undefined,
      targetTable: targetTableInput.trim() || undefined,
      from: fromInput || undefined,
      to: toInput || undefined,
    });
  };

  const handleResetFilter = () => {
    setUserIdInput("");
    setTargetIdInput("");
    setActionInput("");
    setTargetTableInput("");
    setFromInput("");
    setToInput("");
    setPageSizeInput(20);
    setError("");
    setAppliedFilters({ page: 1, pageSize: 20 });
  };

  const handlePageChange = (newPage: number) => {
    setAppliedFilters((prev) => ({
      ...prev,
      page: newPage,
    }));
  };

  const handleOpenDetail = async (id: number) => {
    setModalOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setSelectedDetail(null);

    try {
      const res = await getAuditLogById(id);
      setSelectedDetail(res.data);
    } catch (err: unknown) {
      let msg = "Gagal memuat detail audit log.";
      if (axios.isAxiosError(err)) {
        msg = err.response?.data?.message || msg;
      }
      setDetailError(msg);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedDetail(null);
    setDetailError("");
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "medium",
      });
    } catch {
      return iso;
    }
  };

  const getActionBadgeClass = (action: string) => {
    if (action === "LOGIN" || action === "LOGOUT") return "badge-owner";
    if (action.startsWith("CREATE")) return "badge-customer";
    if (action.startsWith("DELETE")) return "badge-danger";
    return "badge-admin";
  };

  if (authLoading) {
    return (
      <div className="container">
        <div className="state-container">
          <div className="spinner"></div>
          <p className="state-title">Memeriksa otorisasi...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container">
        <div className="state-container">
          <div className="state-icon">🔒</div>
          <h2 className="state-title">Autentikasi Diperlukan</h2>
          <p className="state-message">
            Silakan login sebagai Admin untuk mengakses halaman Audit Log.
          </p>
          <div style={{ marginTop: "16px", display: "flex", gap: "10px" }}>
            <Link to="/login" className="btn btn-primary">
              Login Sekarang
            </Link>
            <Link to="/" className="btn btn-secondary">
              Kembali
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="container">
        <div className="state-container">
          <div className="state-icon">🚫</div>
          <h2 className="state-title">Akses Ditolak (403 Forbidden)</h2>
          <p className="state-message">
            Halaman Audit Log hanya dapat diakses oleh pengguna dengan role{" "}
            <strong>Admin</strong>.
          </p>
          <Link to="/" className="btn btn-secondary" style={{ marginTop: "16px" }}>
            ← Kembali ke Daftar Kantin
          </Link>
        </div>
      </div>
    );
  }

  const totalPages = Math.max(1, pagination.totalPages || 0);

  return (
    <div className="container">
      {/* Header Banner */}
      <section className="hero-banner audit-hero">
        <div className="hero-content">
          <h1>Audit Log Aktivitas Sistem</h1>
          <p>
            Pantau catatan aktivitas autentikasi dan mutasi data secara aman dan trasparan
          </p>
        </div>
      </section>

      {/* Filter Panel */}
      <section className="audit-filter-card">
        <form onSubmit={handleApplyFilter} className="audit-filter-grid">
          <div className="form-group">
            <label htmlFor="filter-userId">User ID</label>
            <input
              id="filter-userId"
              type="number"
              min="1"
              placeholder="Contoh: 1"
              value={userIdInput}
              onChange={(e) => setUserIdInput(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-targetId">Target ID</label>
            <input
              id="filter-targetId"
              type="number"
              min="1"
              placeholder="Contoh: 5"
              value={targetIdInput}
              onChange={(e) => setTargetIdInput(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-action">Action</label>
            <input
              id="filter-action"
              type="text"
              list="audit-action-list"
              placeholder="Contoh: LOGIN, LOGOUT"
              value={actionInput}
              onChange={(e) => setActionInput(e.target.value)}
            />
            <datalist id="audit-action-list">
              <option value="LOGIN" />
              <option value="LOGOUT" />
              <option value="CREATE_STALL" />
              <option value="UPDATE_STALL" />
              <option value="DELETE_STALL" />
              <option value="CREATE_REVIEW" />
            </datalist>
          </div>

          <div className="form-group">
            <label htmlFor="filter-targetTable">Target Table</label>
            <input
              id="filter-targetTable"
              type="text"
              list="audit-table-list"
              placeholder="Contoh: USERS, STALLS"
              value={targetTableInput}
              onChange={(e) => setTargetTableInput(e.target.value)}
            />
            <datalist id="audit-table-list">
              <option value="USERS" />
              <option value="STALLS" />
              <option value="REVIEWS" />
              <option value="MENU_ITEMS" />
              <option value="ORDERS" />
            </datalist>
          </div>

          <div className="form-group">
            <label htmlFor="filter-from">Dari Tanggal</label>
            <input
              id="filter-from"
              type="date"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-to">Sampai Tanggal</label>
            <input
              id="filter-to"
              type="date"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-pageSize">Jumlah / Halaman</label>
            <select
              id="filter-pageSize"
              value={pageSizeInput}
              onChange={(e) => setPageSizeInput(Number(e.target.value))}
            >
              <option value={10}>10 data</option>
              <option value={20}>20 data</option>
              <option value={50}>50 data</option>
              <option value={100}>100 data</option>
            </select>
          </div>

          <div className="audit-filter-actions">
            <button type="submit" className="btn btn-primary">
              🔍 Terapkan Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilter}
              className="btn btn-secondary"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: "20px" }}>
          ⚠️ {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="state-container">
          <div className="spinner"></div>
          <p className="state-title">Memuat audit log...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && items.length === 0 && (
        <div className="state-container">
          <div className="state-icon">📋</div>
          <h2 className="state-title">Tidak Ada Catatan Audit</h2>
          <p className="state-message">
            Belum ada catatan audit log yang sesuai dengan filter yang dipilih.
          </p>
          <button
            type="button"
            onClick={handleResetFilter}
            className="btn btn-secondary"
            style={{ marginTop: "16px" }}
          >
            Reset Filter
          </button>
        </div>
      )}

      {/* Table */}
      {!loading && items.length > 0 && (
        <>
          <div className="audit-table-card">
            <div className="audit-table-wrapper">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Waktu</th>
                    <th>Pengguna</th>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Result</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="audit-id-cell">#{item.id}</td>
                      <td>{formatDateTime(item.createdAt)}</td>
                      <td>
                        <div className="audit-user-cell">
                          <span className="audit-user-name">{item.userName}</span>
                          <span className="audit-user-email">
                            {item.userEmail} (ID: {item.userId})
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${getActionBadgeClass(item.action)}`}>
                          {item.action}
                        </span>
                      </td>
                      <td>
                        <span className="stall-card-tag">
                          {item.targetTable} #{item.targetId}
                        </span>
                      </td>
                      <td>
                        {item.metadata?.result ? (
                          <span
                            className={`badge ${item.metadata.result === "success"
                              ? "badge-customer"
                              : "badge-danger"
                              }`}
                          >
                            {String(item.metadata.result)}
                          </span>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(item.id)}
                          className="btn btn-sm btn-outline"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, pagination.page - 1))}
              disabled={pagination.page <= 1}
            >
              ← Sebelumnya
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
              <button
                key={pg}
                type="button"
                className={pg === pagination.page ? "active" : ""}
                onClick={() => handlePageChange(pg)}
              >
                {pg}
              </button>
            ))}

            <button
              type="button"
              onClick={() =>
                handlePageChange(Math.min(totalPages, pagination.page + 1))
              }
              disabled={pagination.page >= totalPages}
            >
              Selanjutnya →
            </button>

            <span className="pagination-info">
              Halaman {pagination.page} dari {pagination.totalPages} (Total{" "}
              {pagination.total} log)
            </span>
          </div>
        </>
      )}

      {/* Detail Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={handleCloseModal}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-modal-title"
          >
            <div className="modal-header">
              <h2 id="audit-modal-title">
                Detail Audit Log {selectedDetail ? `#${selectedDetail.id}` : ""}
              </h2>
              <button
                type="button"
                className="modal-close"
                onClick={handleCloseModal}
                aria-label="Tutup modal"
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {detailLoading && (
                <div className="state-container" style={{ border: "none", boxShadow: "none", padding: "32px 16px" }}>
                  <div className="spinner"></div>
                  <p className="state-title">Memuat detail log...</p>
                </div>
              )}

              {!detailLoading && detailError && (
                <div className="alert alert-error">⚠️ {detailError}</div>
              )}

              {!detailLoading && !detailError && selectedDetail && (
                <div className="audit-detail-content">
                  <div className="audit-detail-grid">
                    <div className="audit-detail-item">
                      <span className="detail-section-title">Action</span>
                      <div>
                        <span
                          className={`badge ${getActionBadgeClass(
                            selectedDetail.action
                          )}`}
                        >
                          {selectedDetail.action}
                        </span>
                      </div>
                    </div>

                    <div className="audit-detail-item">
                      <span className="detail-section-title">Target</span>
                      <div className="audit-detail-value">
                        {selectedDetail.targetTable} #{selectedDetail.targetId}
                      </div>
                    </div>

                    <div className="audit-detail-item">
                      <span className="detail-section-title">Pengguna</span>
                      <div className="audit-detail-value">
                        {selectedDetail.userName} ({selectedDetail.userEmail}) — ID:{" "}
                        {selectedDetail.userId}
                      </div>
                    </div>

                    <div className="audit-detail-item">
                      <span className="detail-section-title">Waktu</span>
                      <div className="audit-detail-value">
                        {formatDateTime(selectedDetail.createdAt)}
                      </div>
                    </div>

                    <div className="audit-detail-item">
                      <span className="detail-section-title">IP Address</span>
                      <div className="audit-detail-value code-inline">
                        {selectedDetail.metadata?.ip_address
                          ? String(selectedDetail.metadata.ip_address)
                          : "-"}
                      </div>
                    </div>

                    <div className="audit-detail-item">
                      <span className="detail-section-title">Result / Role</span>
                      <div className="audit-detail-value">
                        {selectedDetail.metadata?.result
                          ? String(selectedDetail.metadata.result)
                          : "-"}{" "}
                        {selectedDetail.metadata?.role
                          ? `(${String(selectedDetail.metadata.role)})`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div className="audit-detail-item" style={{ marginTop: "14px" }}>
                    <span className="detail-section-title">User Agent</span>
                    <div className="audit-detail-value code-inline">
                      {selectedDetail.metadata?.user_agent
                        ? String(selectedDetail.metadata.user_agent)
                        : "-"}
                    </div>
                  </div>

                  <div className="audit-detail-item" style={{ marginTop: "16px" }}>
                    <span className="detail-section-title">Metadata (JSON)</span>
                    <pre className="audit-metadata-pre">
                      {selectedDetail.metadata
                        ? JSON.stringify(selectedDetail.metadata, null, 2)
                        : "null"}
                    </pre>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                onClick={handleCloseModal}
                className="btn btn-secondary"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
