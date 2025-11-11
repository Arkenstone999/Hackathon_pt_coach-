import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { api } from '../services/api';

const TherapistReports = () => {
  const [sessions, setSessions] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [sessionsData, exercisesData] = await Promise.all([
        api.getSessions(),
        api.getExercises()
      ]);
      setSessions(sessionsData);
      setExercises(exercisesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getExerciseName = (exerciseId) => {
    const exercise = exercises.find((ex) => ex.id === exerciseId);
    return exercise ? exercise.name : exerciseId;
  };

  const calculateStats = () => {
    if (sessions.length === 0) {
      return {
        totalSessions: 0,
        totalReps: 0,
        avgDuration: 0,
        weekSessions: 0,
        complianceRate: 0
      };
    }

    const totalReps = sessions.reduce((sum, s) => sum + s.reps, 0);
    const avgDuration = sessions.reduce((sum, s) => sum + s.duration_sec, 0) / sessions.length;

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const weekSessions = sessions.filter((s) => {
      const sessionDate = new Date(s.timestamp);
      return sessionDate >= oneWeekAgo;
    }).length;

    const prescribedPerWeek = 3;
    const complianceRate = (weekSessions / prescribedPerWeek) * 100;

    return {
      totalSessions: sessions.length,
      totalReps,
      avgDuration: Math.round(avgDuration),
      weekSessions,
      complianceRate: Math.min(complianceRate, 100)
    };
  };

  const prepareChartData = () => {
    const exerciseGroups = {};

    sessions.forEach((session) => {
      if (!exerciseGroups[session.exercise]) {
        exerciseGroups[session.exercise] = [];
      }
      exerciseGroups[session.exercise].push(session);
    });

    return Object.entries(exerciseGroups).map(([exerciseId, sessions]) => ({
      exercise: exerciseId,
      data: sessions.map((s) => ({
        date: new Date(s.timestamp).toLocaleDateString(),
        shoulder: s.avg_shoulder_angle,
        knee: s.avg_knee_angle,
        hip: s.avg_hip_angle,
        reps: s.reps
      }))
    }));
  };

  const stats = calculateStats();
  const chartData = prepareChartData();

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading reports...</div>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>Therapist Dashboard</h2>
        <div style={styles.emptyState}>
          No session data available. Complete an exercise session to see reports here.
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Therapist Dashboard</h2>
      <h3 style={styles.subtitle}>Patient Progress and Compliance</h3>

      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Total Sessions</div>
          <div style={styles.statValue}>{stats.totalSessions}</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Total Reps</div>
          <div style={styles.statValue}>{stats.totalReps}</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statLabel}>Avg Duration</div>
          <div style={styles.statValue}>{stats.avgDuration}s</div>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Compliance Tracking</h3>
        <div style={styles.complianceContainer}>
          <div style={styles.complianceText}>
            This week: {stats.weekSessions}/3 sessions ({stats.complianceRate.toFixed(0)}%)
          </div>
          <div style={styles.progressBar}>
            <div
              style={{
                ...styles.progressFill,
                width: `${stats.complianceRate}%`
              }}
            />
          </div>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Session History</h3>
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeader}>
                <th style={styles.th}>Timestamp</th>
                <th style={styles.th}>Exercise</th>
                <th style={styles.th}>Reps</th>
                <th style={styles.th}>Shoulder Avg Angle</th>
                <th style={styles.th}>Knee Avg Angle</th>
                <th style={styles.th}>Hip Avg Angle</th>
                <th style={styles.th}>Duration</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session, idx) => (
                <tr key={idx} style={styles.tableRow}>
                  <td style={styles.td}>{session.timestamp}</td>
                  <td style={styles.td}>{getExerciseName(session.exercise)}</td>
                  <td style={styles.td}>{session.reps}</td>
                  <td style={styles.td}>{session.avg_shoulder_angle.toFixed(1)}°</td>
                  <td style={styles.td}>{session.avg_knee_angle.toFixed(1)}°</td>
                  <td style={styles.td}>{session.avg_hip_angle.toFixed(1)}°</td>
                  <td style={styles.td}>{session.duration_sec}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Range of Motion Progress</h3>
        {chartData.map((exerciseData) => (
          <div key={exerciseData.exercise} style={styles.chartContainer}>
            <h4 style={styles.chartTitle}>{getExerciseName(exerciseData.exercise)}</h4>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={exerciseData.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                <XAxis dataKey="date" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#2a2a2a',
                    border: '1px solid #444',
                    color: '#ffffff'
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="shoulder" stroke="#ff6b6b" name="Shoulder" />
                <Line type="monotone" dataKey="knee" stroke="#4ecdc4" name="Knee" />
                <Line type="monotone" dataKey="hip" stroke="#ffe66d" name="Hip" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: '30px',
    backgroundColor: '#1a1a1a',
    minHeight: '100vh',
    color: '#ffffff'
  },
  title: {
    fontSize: '32px',
    marginBottom: '10px',
    fontWeight: 'bold'
  },
  subtitle: {
    fontSize: '18px',
    color: '#888',
    marginBottom: '30px'
  },
  loading: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '50vh',
    fontSize: '20px',
    color: '#888'
  },
  emptyState: {
    padding: '60px',
    textAlign: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: '8px',
    fontSize: '16px',
    color: '#888'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  statCard: {
    backgroundColor: '#2a2a2a',
    padding: '25px',
    borderRadius: '8px',
    border: '1px solid #444'
  },
  statLabel: {
    fontSize: '14px',
    color: '#888',
    marginBottom: '10px',
    textTransform: 'uppercase',
    fontWeight: 'bold'
  },
  statValue: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#ffffff'
  },
  section: {
    marginTop: '40px'
  },
  sectionTitle: {
    fontSize: '24px',
    marginBottom: '20px',
    fontWeight: 'bold'
  },
  complianceContainer: {
    backgroundColor: '#2a2a2a',
    padding: '20px',
    borderRadius: '8px',
    border: '1px solid #444'
  },
  complianceText: {
    fontSize: '16px',
    marginBottom: '15px'
  },
  progressBar: {
    width: '100%',
    height: '30px',
    backgroundColor: '#3a3a3a',
    borderRadius: '15px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#00aa00',
    transition: 'width 0.5s ease'
  },
  tableContainer: {
    backgroundColor: '#2a2a2a',
    borderRadius: '8px',
    border: '1px solid #444',
    overflowX: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  tableHeader: {
    backgroundColor: '#333'
  },
  th: {
    padding: '15px',
    textAlign: 'left',
    fontSize: '14px',
    fontWeight: 'bold',
    borderBottom: '2px solid #444'
  },
  tableRow: {
    borderBottom: '1px solid #333'
  },
  td: {
    padding: '12px 15px',
    fontSize: '14px'
  },
  chartContainer: {
    backgroundColor: '#2a2a2a',
    padding: '20px',
    borderRadius: '8px',
    border: '1px solid #444',
    marginBottom: '20px'
  },
  chartTitle: {
    fontSize: '18px',
    marginBottom: '15px',
    fontWeight: 'bold'
  }
};

export default TherapistReports;
