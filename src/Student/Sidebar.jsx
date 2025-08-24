import React from 'react';
import { useNavigate } from 'react-router-dom';
import mcsLogo from '../images/mcs-logo.png';

const StudentSidebar = ({ onAddInternship, studentData }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear token/session if used
    localStorage.removeItem("studentToken");
    navigate('/login/student');
  };

  return (
    <div
      style={{
        width: '250px',
        height: '100vh',
        backgroundColor: '#2c3e50',
        color: '#ecf0f1',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between', // ensures footer section stays at bottom
        boxShadow: '2px 0 5px rgba(0,0,0,0.1)',
        position: 'fixed', // prevent overlap with main content
        left: 0,
        top: 0,
      }}
    >
      {/* Top Section */}
      <div>
        {/* Logo */}
        <div style={{ textAlign: 'center', margin: '20px 0' }}>
          <img
            src={mcsLogo}
            alt="MCS Logo"
            style={{ width: '80px', height: 'auto' }}
          />
          <h2 style={{ marginTop: '10px', fontSize: '18px' }}>Student Portal</h2>
        </div>

        {/* Navigation */}
        <div style={{ padding: '0 20px' }}>
          <h3
            style={{
              color: '#bdc3c7',
              fontSize: '14px',
              textTransform: 'uppercase',
              marginBottom: '15px',
            }}
          >
            Navigation
          </h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li
              style={{
                padding: '10px 15px',
                borderRadius: '4px',
                backgroundColor: '#34495e',
                marginBottom: '5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span style={{ marginLeft: '10px' }}>Student Dashboard</span>
            </li>
            <li
              style={{
                padding: '10px 15px',
                borderRadius: '4px',
                marginBottom: '5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                transition: 'background-color 0.3s',
              }}
              onClick={onAddInternship}
            >
              <span style={{ marginLeft: '10px' }}>Add Internship</span>
            </li>
          </ul>
        </div>

        {/* Student Info */}
        <div
          style={{
            padding: '15px 20px',
            marginTop: '20px',
            backgroundColor: '#34495e',
            borderRadius: '4px',
            margin: '0 20px',
          }}
        >
          <h3 style={{ fontSize: '16px', marginBottom: '10px' }}>
            Student Information
          </h3>
          {studentData ? (
            <>
              <p style={{ fontSize: '14px', margin: '5px 0' }}>
                <strong>Name:</strong> {studentData.name || 'N/A'}
              </p>
              <p style={{ fontSize: '14px', margin: '5px 0' }}>
                <strong>Internships:</strong> {studentData.internshipsDone || 0}
              </p>
              <p style={{ fontSize: '14px', margin: '5px 0' }}>
                <strong>Batch:</strong> {studentData.batch || 'N/A'}
              </p>
            </>
          ) : (
            <p style={{ fontSize: '14px', color: '#bdc3c7' }}>
              No student data available
            </p>
          )}
        </div>
      </div>

      {/* Bottom Section (Logout) */}
      <div style={{ padding: '20px' }}>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            backgroundColor: '#e74c3c',
            color: 'white',
            border: 'none',
            padding: '10px 15px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Logout
        </button>
      </div>
    </div>
  );
};

export default StudentSidebar;