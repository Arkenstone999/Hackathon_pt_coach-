import React, { useState } from 'react';
import ExerciseSession from './components/ExerciseSession';
import SimpleTherapistDashboard from './components/SimpleTherapistDashboard';

function App() {
  const [currentPage, setCurrentPage] = useState('session');

  return (
    <div style={styles.app}>
      <nav style={styles.navbar}>
        <div style={styles.navBrand}>PT Coach</div>
        <div style={styles.navLinks}>
          <button
            onClick={() => setCurrentPage('session')}
            style={{
              ...styles.navButton,
              ...(currentPage === 'session' ? styles.navButtonActive : {})
            }}
          >
            Exercise Session
          </button>
          <button
            onClick={() => setCurrentPage('reports')}
            style={{
              ...styles.navButton,
              ...(currentPage === 'reports' ? styles.navButtonActive : {})
            }}
          >
            Therapist Reports
          </button>
        </div>
      </nav>

      <main style={styles.main}>
        {currentPage === 'session' ? (
          <ExerciseSession />
        ) : (
          <SimpleTherapistDashboard />
        )}
      </main>
    </div>
  );
}

const styles = {
  app: {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#1a1a1a'
  },
  navbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    backgroundColor: '#2a2a2a',
    borderBottom: '1px solid #444'
  },
  navBrand: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#ffffff'
  },
  navLinks: {
    display: 'flex',
    gap: '10px'
  },
  navButton: {
    padding: '10px 20px',
    backgroundColor: '#3a3a3a',
    color: '#ffffff',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '16px',
    transition: 'background-color 0.3s'
  },
  navButtonActive: {
    backgroundColor: '#00aa00'
  },
  main: {
    flex: 1,
    overflow: 'auto'
  }
};

export default App;
