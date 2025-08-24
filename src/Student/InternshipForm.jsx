// src/Student/InternshipForm.jsx
import React, { useEffect, useState } from "react";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export default function InternshipForm({ onClose, onSubmit, editingInternship }) {
  // controlled fields so editing pre-fills properly
  const [internshipType, setInternshipType] = useState("");
  const [reportingOfficer, setReportingOfficer] = useState("");
  const [organization, setOrganization] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [duration, setDuration] = useState("");
  const [year, setYear] = useState("");

  const [fileNames, setFileNames] = useState({
    evidences: "",
    survey1: "",
    survey2: "",
    survey3: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Prefill when in edit mode
  useEffect(() => {
    if (editingInternship) {
      setInternshipType(editingInternship.internship_type || "");
      setReportingOfficer(editingInternship.reporting_officer_name || "");
      setOrganization(editingInternship.organization || "");
      setContact(editingInternship.contact || "");
      setEmail(editingInternship.email || "");
      setWebsite(editingInternship.website || "");
      setDuration(editingInternship.internship_duration ?? "");
      setYear(editingInternship.year_of_completion ?? "");

      setFileNames({
        evidences: editingInternship.evidences_mimetype ? "Already uploaded" : "",
        survey1: editingInternship.survey1_mimetype ? "Already uploaded" : "",
        survey2: editingInternship.survey2_mimetype ? "Already uploaded" : "",
        survey3: editingInternship.survey3_mimetype ? "Already uploaded" : "",
      });
    } else {
      // clear when creating new
      setInternshipType("");
      setReportingOfficer("");
      setOrganization("");
      setContact("");
      setEmail("");
      setWebsite("");
      setDuration("");
      setYear("");
      setFileNames({ evidences: "", survey1: "", survey2: "", survey3: "" });
      setError("");
    }
  }, [editingInternship]);

  const validateFile = (file) => {
    if (!file) return null;
    if (!ALLOWED_MIMES.has(file.type)) {
      return `Invalid file type for "${file.name}". Allowed: PDF, DOC, DOCX.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File too large: "${file.name}". Max ${MAX_FILE_SIZE / (1024 * 1024)} MB.`;
    }
    return null;
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setFileNames((prev) => ({ ...prev, [name]: files[0] ? files[0].name : "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      // basic required checks (backend enforces same)
      if (!internshipType || !organization || !duration || !year) {
        setError("Please fill required fields: Type, Organization, Duration, Year.");
        setSubmitting(false);
        return;
      }

      // build FormData with exact keys backend expects
      const fd = new FormData();
      fd.append("internship_type", internshipType);
      fd.append("reporting_officer_name", reportingOfficer || "");
      fd.append("organization", organization);
      fd.append("contact", contact || "");
      fd.append("email", email || "");
      fd.append("website", website || "");
      fd.append("internship_duration", duration);
      fd.append("year_of_completion", year);

      // pick files by DOM (file inputs are uncontrolled)
      const formEl = e.target;
      const evidencesFile = formEl.evidences?.files?.[0] || null;
      const survey1File = formEl.survey1?.files?.[0] || null;
      const survey2File = formEl.survey2?.files?.[0] || null;
      const survey3File = formEl.survey3?.files?.[0] || null;

      // validate files if provided
      const checks = [
        { file: evidencesFile, name: "Evidences" },
        { file: survey1File, name: "Survey 1" },
        { file: survey2File, name: "Survey 2" },
        { file: survey3File, name: "Survey 3" },
      ];
      for (const c of checks) {
        if (c.file) {
          const v = validateFile(c.file);
          if (v) {
            setError(v);
            setSubmitting(false);
            return;
          }
        }
      }

      if (evidencesFile) fd.append("evidences", evidencesFile);
      if (survey1File) fd.append("survey1", survey1File);
      if (survey2File) fd.append("survey2", survey2File);
      if (survey3File) fd.append("survey3", survey3File);

      // call parent handler. Parent should POST to /api/internships (create) or PUT /api/internships/:id (update)
      if (typeof onSubmit !== "function") {
        throw new Error("Submission handler missing");
      }

      // if editing, pass id as second arg (parent handles route)
      const internshipId = editingInternship ? editingInternship.internship_id : null;
      await onSubmit(fd, internshipId);

      setSubmitting(false);
      onClose?.();
    } catch (err) {
      console.error("InternshipForm submit error:", err);
      setError(err?.message || "Failed to submit internship");
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.5)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: "#fff",
          width: "92%",
          maxWidth: 900,
          borderRadius: 8,
          padding: 20,
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>{editingInternship ? "Edit Internship" : "Add New Internship"}</h2>
          <button onClick={() => onClose?.()} style={{ fontSize: 22, border: "none", background: "transparent", cursor: "pointer" }}>
            ×
          </button>
        </div>

        {error && <div style={{ color: "crimson", marginBottom: 12 }}>{error}</div>}

        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Internship Type *</label>
              <select
                name="internship_type"
                value={internshipType}
                onChange={(e) => setInternshipType(e.target.value)}
                required
                style={{ width: "100%", padding: 8 }}
              >
                <option value="">Select Type</option>
                <option value="Summer">Summer</option>
                <option value="Winter">Winter</option>
                <option value="Semester">Semester</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Reporting Officer</label>
              <input
                name="reporting_officer_name"
                placeholder="Officer name"
                value={reportingOfficer}
                onChange={(e) => setReportingOfficer(e.target.value)}
                style={{ width: "100%", padding: 8 }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Organization *</label>
              <input
                name="organization"
                placeholder="Company / Organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                required
                style={{ width: "100%", padding: 8 }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Contact</label>
              <input
                name="contact"
                placeholder="+1234567890"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                style={{ width: "100%", padding: 8 }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Email</label>
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ width: "100%", padding: 8 }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Website</label>
              <input
                name="website"
                type="url"
                placeholder="https://..."
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                style={{ width: "100%", padding: 8 }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Duration (weeks) *</label>
              <input
                name="internship_duration"
                type="number"
                min="0"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                required
                style={{ width: "100%", padding: 8 }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: 6 }}>Year of Completion *</label>
              <input
                name="year_of_completion"
                type="number"
                min="2000"
                max="2099"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
                style={{ width: "100%", padding: 8 }}
              />
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <h4 style={{ marginBottom: 8 }}>File uploads (optional) — PDF / DOC / DOCX, max 5MB each</h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ display: "block", marginBottom: 6 }}>Evidences</label>
                <input type="file" name="evidences" accept=".pdf,.doc,.docx" onChange={handleFileChange} />
                {fileNames.evidences ? <div style={{ fontSize: 12, marginTop: 6 }}>{fileNames.evidences}</div> : null}
              </div>

              <div>
                <label style={{ display: "block", marginBottom: 6 }}>Survey 1</label>
                <input type="file" name="survey1" accept=".pdf,.doc,.docx" onChange={handleFileChange} />
                {fileNames.survey1 ? <div style={{ fontSize: 12, marginTop: 6 }}>{fileNames.survey1}</div> : null}
              </div>

              <div>
                <label style={{ display: "block", marginBottom: 6 }}>Survey 2</label>
                <input type="file" name="survey2" accept=".pdf,.doc,.docx" onChange={handleFileChange} />
                {fileNames.survey2 ? <div style={{ fontSize: 12, marginTop: 6 }}>{fileNames.survey2}</div> : null}
              </div>

              <div>
                <label style={{ display: "block", marginBottom: 6 }}>Survey 3</label>
                <input type="file" name="survey3" accept=".pdf,.doc,.docx" onChange={handleFileChange} />
                {fileNames.survey3 ? <div style={{ fontSize: 12, marginTop: 6 }}>{fileNames.survey3}</div> : null}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18 }}>
            <a
              href="http://localhost:5000/static/files/surveys_zip.zip"
              download
              style={{ backgroundColor: "#3498db", color: "white", padding: "8px 12px", borderRadius: 6, textDecoration: "none" }}
            >
              Download Survey Templates
            </a>

            <div>
              <button
                type="button"
                onClick={() => onClose?.()}
                style={{ marginRight: 8, padding: "8px 12px", borderRadius: 6, background: "#95a5a6", color: "white", border: "none", cursor: "pointer" }}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                style={{ padding: "8px 12px", borderRadius: 6, background: "#2ecc71", color: "white", border: "none", cursor: submitting ? "not-allowed" : "pointer" }}
              >
                {submitting ? (editingInternship ? "Updating..." : "Submitting...") : (editingInternship ? "Update Internship" : "Submit Internship")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
