// src/Student/StudentMain.jsx
import React, { useState, useEffect } from "react";
import StudentSidebar from "./Sidebar";
import InternshipForm from "./InternshipForm";

const API_URL = "http://localhost:5000/api";

function getToken() {
  return localStorage.getItem("token");
}

export default function StudentMain() {
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [cvUploaded, setCvUploaded] = useState(false);
  const [internships, setInternships] = useState([]);
  const [studentData, setStudentData] = useState(null);
  const [authError, setAuthError] = useState("");
  const [editingInternship, setEditingInternship] = useState(null);
  const [busyAction, setBusyAction] = useState(false);
  const [globalError, setGlobalError] = useState("");

  const authHeaders = () => {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // ---------------- Fetch Student + Internships ----------------
  const fetchData = async () => {
    setLoading(true);
    setGlobalError("");
    try {
      const meRes = await fetch(`${API_URL}/students/me`, {
        method: "GET",
        headers: { ...authHeaders() },
      });
      if (meRes.status === 401 || meRes.status === 403) {
        setAuthError("Your session has expired. Please log in again.");
        setLoading(false);
        return;
      }
      if (!meRes.ok) {
        setGlobalError("Failed to get your profile info.");
        setLoading(false);
        return;
      }
      const meJson = await meRes.json();
      const studentId = meJson.student_id;
      if (!studentId) {
        setGlobalError("Profile data missing student id.");
        setLoading(false);
        return;
      }

      const studentRes = await fetch(`${API_URL}/students/${studentId}`, {
        method: "GET",
        headers: { ...authHeaders() },
      });
      if (!studentRes.ok) {
        setGlobalError("Failed to load full profile.");
        setLoading(false);
        return;
      }
      const studentJson = await studentRes.json();
      setStudentData(studentJson);
      setCvUploaded(Boolean(studentJson.cv));

      const internshipsRes = await fetch(`${API_URL}/internships`, {
        method: "GET",
        headers: { ...authHeaders() },
      });
      if (!internshipsRes.ok) {
        setInternships([]);
        setLoading(false);
        return;
      }
      const internshipsJson = await internshipsRes.json();
      setInternships(Array.isArray(internshipsJson) ? internshipsJson : []);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setGlobalError("Unexpected error while fetching data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ---------------- Internship CRUD ----------------
  const handleSubmitInternship = async (formData, internshipId = null) => {
    setBusyAction(true);
    try {
      const url = internshipId
        ? `${API_URL}/internships/${internshipId}`
        : `${API_URL}/internships`;
      const method = internshipId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { ...authHeaders() },
        body: formData,
      });

      if (res.status === 401 || res.status === 403) {
        setAuthError("Your session has expired or you are not logged in.");
        return;
      }
      if (!res.ok) throw new Error(`Server error ${res.status}`);

      await fetchData();
      setEditingInternship(null);
      setShowForm(false);
      return await res.json();
    } catch (err) {
      console.error("Error saving internship:", err);
      alert(err.message || "Failed to save internship");
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteInternship = async (id) => {
    if (!window.confirm("Are you sure you want to delete this internship?"))
      return;
    setBusyAction(true);
    try {
      const res = await fetch(`${API_URL}/internships/${id}`, {
        method: "DELETE",
        headers: { ...authHeaders() },
      });
      if (!res.ok) throw new Error("Failed to delete internship");

      await fetchData();
      alert("Internship deleted successfully");
    } catch (err) {
      console.error("Error deleting internship:", err);
      alert(err.message || "Failed to delete internship");
    } finally {
      setBusyAction(false);
    }
  };

  const handleDownloadFile = async (
    internshipId,
    type,
    suggestedName = null
  ) => {
    try {
      const res = await fetch(
        `${API_URL}/internships/${internshipId}/files/${type}`,
        { method: "GET", headers: { ...authHeaders() } }
      );
      if (!res.ok) throw new Error(`Failed to download (${res.status})`);

      const blob = await res.blob();
      const contentType = res.headers.get("Content-Type") || "";
      let ext = "bin";
      if (contentType.includes("pdf")) ext = "pdf";
      else if (contentType.includes("word")) ext = "docx";
      const filename = suggestedName || `${type}_${internshipId}.${ext}`;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading file:", err);
      alert(err.message || "Failed to download file");
    }
  };

  // ---------------- CV Actions ----------------
  const handleUploadCV = () => {
    if (!studentData?.student_id) return;
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".pdf,.doc,.docx";
    fileInput.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        alert("File too large. Max 5MB.");
        return;
      }
      try {
        setBusyAction(true);
        const fd = new FormData();
        fd.append("cv", file);
        const res = await fetch(
          `${API_URL}/students/${studentData.student_id}/cv`,
          { method: "POST", headers: { ...authHeaders() }, body: fd }
        );
        if (!res.ok) throw new Error("Failed to upload CV");
        setCvUploaded(true);
        await fetchData();
        alert("CV uploaded successfully");
      } catch (err) {
        alert(err.message || "Failed to upload CV");
      } finally {
        setBusyAction(false);
      }
    };
    fileInput.click();
  };

  const handleViewCV = async () => {
    try {
      const res = await fetch(
        `${API_URL}/students/${studentData.student_id}/cv/open`,
        { method: "GET", headers: { ...authHeaders() } }
      );
      if (!res.ok) throw new Error("Failed to view CV");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");
    } catch (err) {
      alert(err.message || "Failed to view CV");
    }
  };

  const handleDownloadCV = async () => {
    try {
      const res = await fetch(
        `${API_URL}/students/${studentData.student_id}/cv/download`,
        {
          method: "GET",
          headers: { ...authHeaders() },
        }
      );
      if (!res.ok) throw new Error("Failed to download CV");

      const disposition = res.headers.get("Content-Disposition");
      let filename = "CV";
      if (disposition && disposition.includes("filename=")) {
        filename = disposition
          .split("filename=")[1]
          .replace(/["']/g, "")
          .trim();
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename); // ✅ respects original extension
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || "Failed to download CV");
    }
  };

  const handleDeleteCV = async () => {
    if (!window.confirm("Are you sure you want to delete your CV?")) return;
    setBusyAction(true);
    try {
      const res = await fetch(
        `${API_URL}/students/${studentData.student_id}/cv`,
        { method: "DELETE", headers: { ...authHeaders() } }
      );
      if (!res.ok) throw new Error("Failed to delete CV");
      setCvUploaded(false);
      await fetchData();
      alert("CV deleted successfully");
    } catch (err) {
      alert(err.message || "Failed to delete CV");
    } finally {
      setBusyAction(false);
    }
  };

  // ---------------- UI ----------------
  if (authError) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#e74c3c" }}>
        <h2>Authentication required</h2>
        <p>{authError}</p>
      </div>
    );
  }

  if (loading || !studentData) {
    return (
      <div style={{ padding: 40, color: "#7f8c8d" }}>
        Loading student dashboard...
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        marginLeft: 250,
        minHeight: "100vh",
        background: "#f4f6f8",
      }}
    >
      <StudentSidebar
        onAddInternship={() => {
          setEditingInternship(null);
          setShowForm(true);
        }}
        studentData={{
          name: studentData.student_name,
          internshipsDone: internships.length,
          batch: studentData.batch_name || studentData.batch_id,
        }}
        onLogout={() => {
          localStorage.removeItem("token");
          window.location.reload();
        }}
      />

      <div
        style={{
          flex: 1,
          padding: "30px",
          display: "flex",
          flexDirection: "column",
          gap: "30px",
        }}
      >
        {/* Profile Card */}
        <div style={cardStyle}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: 26,
                  fontWeight: "600",
                  color: "#2c3e50",
                }}
              >
                Student Dashboard
              </h1>
              <p style={{ color: "#7f8c8d", marginTop: 6 }}>
                Manage your CV and internships easily.
              </p>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                marginTop: "10px",
              }}
            >
              <Button
                onClick={handleUploadCV}
                disabled={busyAction}
                color="#2ecc71"
              >
                {cvUploaded ? "Replace CV" : "Upload CV"}
              </Button>
              <Button
                onClick={handleViewCV}
                disabled={!cvUploaded || busyAction}
                color="#3498db"
              >
                View
              </Button>
              <Button
                onClick={handleDownloadCV}
                disabled={!cvUploaded || busyAction}
                color="#34495e"
              >
                Download
              </Button>
              <Button
                onClick={handleDeleteCV}
                disabled={!cvUploaded || busyAction}
                color="#e74c3c"
              >
                Delete
              </Button>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 20,
              marginTop: 20,
            }}
          >
            <InfoCard label="Name" value={studentData.student_name} />
            <InfoCard
              label="Registration No."
              value={studentData.registration_number}
            />
            <InfoCard
              label="Batch"
              value={studentData.batch_name || studentData.batch_id}
            />
          </div>
        </div>

        {/* Internship Records */}
        <div style={cardStyle}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: "600",
                color: "#2c3e50",
              }}
            >
              Internship Records
            </h2>
            <Button
              onClick={() => {
                setEditingInternship(null);
                setShowForm(true);
              }}
              color="#2ecc71"
            >
              + Add Internship
            </Button>
          </div>

          {internships.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px 0",
                color: "#7f8c8d",
              }}
            >
              <p style={{ fontSize: 18, margin: 0 }}>
                No internships recorded yet.
              </p>
              <p style={{ marginTop: 6 }}>
                Click "Add Internship" to create your first record.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {internships.map((it) => (
                <InternshipCard
                  key={it.internship_id}
                  internship={it}
                  onEdit={() => {
                    setEditingInternship(it);
                    setShowForm(true);
                  }}
                  onDelete={() => handleDeleteInternship(it.internship_id)}
                  onDownload={handleDownloadFile}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <InternshipForm
          onClose={() => {
            setShowForm(false);
            setEditingInternship(null);
          }}
          onSubmit={(formData) =>
            handleSubmitInternship(formData, editingInternship?.internship_id)
          }
          editingInternship={editingInternship}
        />
      )}
    </div>
  );
}

// ---------------- Reusable UI ----------------
const cardStyle = {
  background: "#fff",
  borderRadius: 12,
  padding: "24px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

const Button = ({ onClick, disabled, children, color }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      background: disabled ? "#bdc3c7" : color,
      color: "#fff",
      border: "none",
      padding: "8px 14px",
      borderRadius: 6,
      cursor: disabled ? "not-allowed" : "pointer",
      fontSize: 14,
      fontWeight: 500,
      transition: "background 0.2s",
    }}
  >
    {children}
  </button>
);

const InfoCard = ({ label, value }) => (
  <div>
    <h4 style={{ margin: 0, color: "#7f8c8d", fontSize: 14 }}>{label}</h4>
    <p
      style={{
        margin: "6px 0 0",
        fontSize: 17,
        fontWeight: 500,
        color: "#2c3e50",
      }}
    >
      {value}
    </p>
  </div>
);

const InternshipCard = ({ internship, onEdit, onDelete, onDownload }) => (
  <div
    style={{
      padding: 18,
      border: "1px solid #eee",
      borderRadius: 10,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
      background: "#fafafa",
    }}
  >
    <div style={{ flex: 1, paddingRight: 20 }}>
      <h3 style={{ margin: 0, color: "#2c3e50", fontSize: 18 }}>
        {internship.organization || "No Organization"}
      </h3>
      <p style={{ color: "#7f8c8d", margin: "6px 0" }}>
        Officer: <strong>{internship.reporting_officer_name || "-"}</strong>
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Badge color="#2c7be5" bg="#ecf6ff">
          {internship.internship_type}
        </Badge>
        <Badge color="#27ae60" bg="#eafaf1">
          {internship.internship_duration} weeks
        </Badge>
        <Badge color="#d35400" bg="#fff3e6">
          {internship.year_of_completion}
        </Badge>
      </div>
    </div>
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 10,
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
          justifyContent: "flex-end",
        }}
      >
        {["evidences", "survey1", "survey2", "survey3"].map((type) =>
          internship[`${type}_mimetype`] ? (
            <Button
              key={type}
              onClick={() =>
                onDownload(
                  internship.internship_id,
                  type,
                  `${type}_${internship.internship_id}`
                )
              }
              color="#0b2e5c"
            >
              {type.toUpperCase()}
            </Button>
          ) : null
        )}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Button onClick={onEdit} color="#50c416ff">
          Edit
        </Button>
        <Button onClick={onDelete} color="#e74c3c">
          Delete
        </Button>
      </div>
    </div>
  </div>
);

const Badge = ({ children, color, bg }) => (
  <span
    style={{
      background: bg,
      color,
      padding: "4px 8px",
      borderRadius: 6,
      fontSize: 13,
      fontWeight: 500,
    }}
  >
    {children}
  </span>
);
