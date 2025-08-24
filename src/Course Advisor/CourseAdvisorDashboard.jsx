// src/CourseAdvisor/CourseAdvisorDashboard.jsx
import React, { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import "./CourseAdvisorDashboard.css";

const CourseAdvisorDashboard = () => {
  const token = localStorage.getItem("token");

  const [internships, setInternships] = useState([]); // ensure array
  const [students, setStudents] = useState([]);
  const [studentsWithoutInternship, setStudentsWithoutInternship] = useState(
    {}
  );
  const [expandedBatches, setExpandedBatches] = useState({});
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [filters, setFilters] = useState({ name: "", batch: "" });

  // Fetch internships of all students in advisor's batch
  const fetchInternships = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/internships/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setInternships(Array.isArray(data) ? data : []); // ensure array
    } catch (err) {
      console.error("Error fetching internships:", err);
      setInternships([]);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/students/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const studentsArray = Array.isArray(data) ? data : data?.students || [];
      setStudents(studentsArray);
    } catch (err) {
      console.error("Error fetching students:", err);
      setStudents([]);
    }
  };

  // Fetch students without internship
  const fetchStudentsWithoutInternship = async () => {
    try {
      const res = await fetch(
        "http://localhost:5000/api/internships/no-internship",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();

      const grouped = {};
      data.forEach((s) => {
        if (!grouped[s.batch_id]) {
          grouped[s.batch_id] = {
            batchName: `${s.batch_name} (${s.batch_year})`,
            students: [],
          };
        }
        grouped[s.batch_id].students.push(s);
      });
      setStudentsWithoutInternship(grouped);
    } catch (err) {
      console.error(err);
      setStudentsWithoutInternship({});
    }
  };

  useEffect(() => {
    fetchInternships();
    fetchStudentsWithoutInternship();
    fetchStudents();
  }, []);

  const toggleBatch = (batchId) => {
    setExpandedBatches((prev) => ({ ...prev, [batchId]: !prev[batchId] }));
  };

  // Filter internships by name and batch
  const filteredInternships = (internships || []).filter((i) => {
    const nameMatch = i.student_name
      .toLowerCase()
      .includes(filters.name.toLowerCase());
    const batchMatch = filters.batch
  ? `${i.batch_name} (${i.batch_year})`
      .toLowerCase()
      .includes(filters.batch.toLowerCase())
  : true;
    return nameMatch && batchMatch;
  });

  const openFile = async (internshipId, type) => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/internships/${internshipId}/files/${type}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("File not found");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");
    } catch (err) {
      console.error(err);
      alert("Could not open file");
    }
  };

  const nonInterneesCount = Object.values(studentsWithoutInternship).reduce(
    (sum, batch) => sum + batch.students.length,
    0
  );

  const studentsWithInternshipsCount = new Set(
  (internships || []).map(i => i.student_id)
).size;

// Prefer true total from /students when available; otherwise derive it safely
const derivedTotal = studentsWithInternshipsCount + nonInterneesCount;
const totalStudents =
  Array.isArray(students) && students.length > 0 ? students.length : derivedTotal;

  const counts = {
    total: totalStudents,
    internees: totalStudents - nonInterneesCount,
    non_internees: nonInterneesCount,
  };

  return (
    <div className="dashboard-wrapper">
      <Sidebar style={{ position: "fixed" }} />
      <main className="dashboard-content">
        {/* Analytics */}
        <section className="analytics-section">
          <div className="card">Total Students: {counts.total}</div>
          <div className="card">With Internship {counts.internees}</div>
          <div className="card">Without Internship {counts.non_internees}</div>
        </section>

        {/* Filters */}
        <section className="filters-section">
          <input
            placeholder="Search Name"
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
          />
          <input
            placeholder="Batch"
            onChange={(e) => setFilters({ ...filters, batch: e.target.value })}
          />
        </section>

        {/* Internships Table */}
        <div className="table-container">
          <table className="students-table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Batch</th>
                <th>Organization</th>
                <th>Type</th>
                <th>Year</th>
                <th>Files</th>
                <th>View</th>
              </tr>
            </thead>
            <tbody>
              {filteredInternships.length === 0 ? (
                <tr>
                  <td colSpan="7" className="no-data">
                    No internships found
                  </td>
                </tr>
              ) : (
                filteredInternships.map((i) => (
                  <tr key={i.internship_id}>
                    <td>{i.student_name}</td>
                    <td>
                      {i.batch_name} ({i.batch_year})
                    </td>
                    <td>{i.organization}</td>
                    <td>{i.internship_type}</td>
                    <td>{i.year_of_completion}</td>
                    <td className="files-cell">
                      {["evidences", "survey1", "survey2", "survey3"].map(
                        (type) =>
                          i[type] && (
                            <button
                              key={type}
                              className="file-btn"
                              onClick={() => openFile(i.internship_id, type)}
                            >
                              {type}
                            </button>
                          )
                      )}
                    </td>
                    <td>
                      <button
                        className="view-btn"
                        onClick={() => setSelectedStudent(i)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Students Without Internships */}
        <div className="no-internship-section">
          <h3>Students Without Internships</h3>
          {Object.keys(studentsWithoutInternship).length === 0 && (
            <p>No students found</p>
          )}
          {Object.entries(studentsWithoutInternship).map(([batchId, batch]) => (
            <div key={batchId} className="batch-container">
              <div
                className="batch-header"
                onClick={() => toggleBatch(batchId)}
              >
                <span>
                  {batch.batchName} — {batch.students.length} student(s)
                </span>
                <span>{expandedBatches[batchId] ? "▲" : "▼"}</span>
              </div>
              {expandedBatches[batchId] && (
                <table className="students-list-table">
                  <thead>
                    <tr>
                      <th style={{ color: "black" }}>Name</th>
                      <th style={{ color: "black" }}>Registration#</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batch.students.map((s) => (
                      <tr key={s.student_id}>
                        <td>{s.student_name}</td>
                        <td>{s.registration_number}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ))}
        </div>

        {/* Modal for Single Student */}
        {selectedStudent && (
          <div className="modal">
            <div className="modal-content">
              <h3>{selectedStudent.student_name} - Internship Details</h3>
              <p>
                <strong>Batch:</strong> {selectedStudent.batch_name} (
                {selectedStudent.batch_year})
              </p>
              <p>
                <strong>Organization:</strong> {selectedStudent.organization}
              </p>
              <p>
                <strong>Type:</strong> {selectedStudent.internship_type}
              </p>
              <p>
                <strong>Year:</strong> {selectedStudent.year_of_completion}
              </p>
              <p>
                <strong>Reporting Officer:</strong>{" "}
                {selectedStudent.reporting_officer_name}
              </p>
              <p>
                <strong>Contact:</strong> {selectedStudent.contact}
              </p>
              <p>
                <strong>Email:</strong>{" "}
                <a href={`mailto:${selectedStudent.email}`}>
                  {selectedStudent.email}
                </a>
              </p>

              <p>
                <strong>Website:</strong>{" "}
                <a
                  href={selectedStudent.website}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {selectedStudent.website}
                </a>
              </p>

              <div className="modal-files">
                {["evidences", "survey1", "survey2", "survey3"].map(
                  (type) =>
                    selectedStudent[type] && (
                      <button
                        key={type}
                        className="file-btn"
                        onClick={() =>
                          openFile(selectedStudent.internship_id, type)
                        }
                      >
                        {type}
                      </button>
                    )
                )}
              </div>
              <button
                className="close-btn"
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CourseAdvisorDashboard;
