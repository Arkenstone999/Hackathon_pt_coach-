import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../services/api';

const SimpleTherapistDashboard = () => {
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

  // Calculate simple metrics
  const getSimpleMetrics = () => {
    if (sessions.length === 0) {
      return {
        qualityScore: 0,
        qualityLabel: 'No Data',
        qualityColor: '#888',
        isImproving: null,
        improvementLabel: 'No Data',
        complianceStatus: 'No Data',
        complianceColor: '#888',
        redFlags: []
      };
    }

    // Get last 7 days of sessions
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentSessions = sessions.filter(s => new Date(s.timestamp) >= sevenDaysAgo);

    // 1. QUALITY SCORE (based on valid reps vs total reps)
    const totalReps = recentSessions.reduce((sum, s) => sum + s.reps, 0);
    const validReps = recentSessions.reduce((sum, s) => sum + (s.valid_reps || s.reps), 0);
    const qualityPercent = totalReps > 0 ? (validReps / totalReps) * 100 : 0;

    let qualityLabel, qualityColor;
    if (qualityPercent >= 80) {
      qualityLabel = 'Excellent';
      qualityColor = '#00aa00';
    } else if (qualityPercent >= 60) {
      qualityLabel = 'Good';
      qualityColor = '#88cc00';
    } else if (qualityPercent >= 40) {
      qualityLabel = 'Needs Work';
      qualityColor = '#ffaa00';
    } else {
      qualityLabel = 'Poor';
      qualityColor = '#ff4444';
    }

    // 2. PROGRESS (comparing first half vs second half of sessions)
    let isImproving = null;
    let improvementLabel = 'Not Enough Data';

    if (sessions.length >= 4) {
      const mid = Math.floor(sessions.length / 2);
      const oldSessions = sessions.slice(0, mid);
      const newSessions = sessions.slice(mid);

      const oldAvgAngle = oldSessions.reduce((sum, s) =>
        sum + (s.avg_shoulder_angle + s.avg_knee_angle + s.avg_hip_angle) / 3, 0
      ) / oldSessions.length;

      const newAvgAngle = newSessions.reduce((sum, s) =>
        sum + (s.avg_shoulder_angle + s.avg_knee_angle + s.avg_hip_angle) / 3, 0
      ) / newSessions.length;

      const improvement = newAvgAngle - oldAvgAngle;

      if (Math.abs(improvement) < 2) {
        isImproving = 'stable';
        improvementLabel = 'Stable';
      } else if (improvement > 0) {
        isImproving = 'up';
        improvementLabel = 'Improving';
      } else {
        isImproving = 'down';
        improvementLabel = 'Declining';
      }
    }

    // 3. COMPLIANCE (did they do sessions this week?)
    const thisWeekSessions = sessions.filter(s => new Date(s.timestamp) >= sevenDaysAgo);
    const complianceStatus = thisWeekSessions.length >= 3 ? 'On Track' :
                             thisWeekSessions.length >= 1 ? 'Partial' : 'Missing';
    const complianceColor = thisWeekSessions.length >= 3 ? '#00aa00' :
                           thisWeekSessions.length >= 1 ? '#ffaa00' : '#ff4444';

    // 4. RED FLAGS
    const redFlags = [];

    // Check for sudden drops in performance
    if (sessions.length >= 2) {
      const lastSession = sessions[sessions.length - 1];
      const prevSession = sessions[sessions.length - 2];

      const lastAvg = (lastSession.avg_shoulder_angle + lastSession.avg_knee_angle + lastSession.avg_hip_angle) / 3;
      const prevAvg = (prevSession.avg_shoulder_angle + prevSession.avg_knee_angle + prevSession.avg_hip_angle) / 3;

      if (lastAvg < prevAvg - 10) {
        redFlags.push({
          type: 'warning',
          message: `Sudden drop in performance: ${prevAvg.toFixed(0)}° → ${lastAvg.toFixed(0)}°`
        });
      }
    }

    // Check for low form quality
    if (qualityPercent < 60) {
      redFlags.push({
        type: 'error',
        message: `Form quality is low (${qualityPercent.toFixed(0)}%)`
      });
    }

    // Check for missed sessions
    if (complianceStatus === 'Missing') {
      redFlags.push({
        type: 'warning',
        message: 'No sessions completed this week'
      });
    }

    return {
      qualityScore: qualityPercent,
      qualityLabel,
      qualityColor,
      isImproving,
      improvementLabel,
      complianceStatus,
      complianceColor,
      redFlags
    };
  };

  // Prepare simple chart data (last 10 sessions)
  const getChartData = () => {
    const last10 = sessions.slice(-10);
    return last10.map((s, idx) => ({
      session: `#${sessions.length - 10 + idx + 1}`,
      angle: Math.round((s.avg_shoulder_angle + s.avg_knee_angle + s.avg_hip_angle) / 3),
      quality: Math.round(((s.valid_reps || s.reps) / s.reps) * 100)
    }));
  };

  const metrics = getSimpleMetrics();
  const chartData = getChartData();

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loading}>Loading...</div>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div style={styles.container}>
        <h2 style={styles.title}>Therapist Dashboard</h2>
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>📊</div>
          <p>No sessions yet. Start exercising to see your progress!</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Therapist Dashboard</h2>
      <p style={styles.subtitle}>Simple overview of patient progress</p>

      {/* BIG 3 METRICS */}
      <div style={styles.metricsGrid}>

        {/* QUALITY */}
        <div style={styles.bigCard}>
          <div style={styles.cardIcon}>✓</div>
          <div style={styles.cardLabel}>Exercise Quality</div>
          <div style={{...styles.cardValue, color: metrics.qualityColor}}>
            {metrics.qualityLabel}
          </div>
          <div style={styles.cardSubtext}>
            {metrics.qualityScore.toFixed(0)}% of reps with good form
          </div>
        </div>

        {/* PROGRESS */}
        <div style={styles.bigCard}>
          <div style={styles.cardIcon}>
            {metrics.isImproving === 'up' && '📈'}
            {metrics.isImproving === 'stable' && '➡️'}
            {metrics.isImproving === 'down' && '📉'}
            {metrics.isImproving === null && '⏳'}
          </div>
          <div style={styles.cardLabel}>Progress Trend</div>
          <div style={{
            ...styles.cardValue,
            color: metrics.isImproving === 'up' ? '#00aa00' :
                   metrics.isImproving === 'down' ? '#ff4444' : '#888'
          }}>
            {metrics.improvementLabel}
          </div>
          <div style={styles.cardSubtext}>
            Comparing recent vs past sessions
          </div>
        </div>

        {/* COMPLIANCE */}
        <div style={styles.bigCard}>
          <div style={styles.cardIcon}>📅</div>
          <div style={styles.cardLabel}>This Week</div>
          <div style={{...styles.cardValue, color: metrics.complianceColor}}>
            {metrics.complianceStatus}
          </div>
          <div style={styles.cardSubtext}>
            {sessions.filter(s => new Date(s.timestamp) >= new Date(Date.now() - 7*24*60*60*1000)).length} sessions completed
          </div>
        </div>
      </div>

      {/* RED FLAGS */}
      {metrics.redFlags.length > 0 && (
        <div style={styles.alertsSection}>
          <h3 style={styles.sectionTitle}>⚠️ Things to Watch</h3>
          {metrics.redFlags.map((flag, idx) => (
            <div
              key={idx}
              style={{
                ...styles.alert,
                borderLeftColor: flag.type === 'error' ? '#ff4444' : '#ffaa00'
              }}
            >
              {flag.message}
            </div>
          ))}
        </div>
      )}

      {/* SIMPLE CHART */}
      <div style={styles.chartSection}>
        <h3 style={styles.sectionTitle}>Progress Over Time</h3>
        <div style={styles.chartCard}>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis dataKey="session" stroke="#888" />
              <YAxis stroke="#888" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#2a2a2a',
                  border: '1px solid #444',
                  color: '#ffffff'
                }}
              />
              <Line
                type="monotone"
                dataKey="angle"
                stroke="#00aaff"
                strokeWidth={3}
                name="Average ROM (°)"
                dot={{ fill: '#00aaff', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <div style={styles.chartHelp}>
            📊 Higher is better • Shows average range of motion per session
          </div>
        </div>
      </div>

      {/* RECENT SESSIONS TABLE */}
      <div style={styles.tableSection}>
        <h3 style={styles.sectionTitle}>Recent Sessions</h3>
        <div style={styles.tableCard}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Exercise</th>
                <th style={styles.th}>Reps</th>
                <th style={styles.th}>Quality</th>
                <th style={styles.th}>Duration</th>
              </tr>
            </thead>
            <tbody>
              {sessions.slice(-5).reverse().map((session, idx) => {
                const quality = ((session.valid_reps || session.reps) / session.reps) * 100;
                const qualityEmoji = quality >= 80 ? '✅' : quality >= 60 ? '⚠️' : '❌';

                return (
                  <tr key={idx} style={styles.tr}>
                    <td style={styles.td}>
                      {new Date(session.timestamp).toLocaleDateString()}
                    </td>
                    <td style={styles.td}>{getExerciseName(session.exercise)}</td>
                    <td style={styles.td}>
                      {session.valid_reps || session.reps}/{session.reps}
                    </td>
                    <td style={styles.td}>
                      {qualityEmoji} {quality.toFixed(0)}%
                    </td>
                    <td style={styles.td}>{Math.floor(session.duration_sec / 60)}m</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: '30px',
    maxWidth: '1200px',
    margin: '0 auto',
    backgroundColor: '#1a1a1a',
    minHeight: '100vh',
    color: '#ffffff'
  },
  title: {
    fontSize: '32px',
    marginBottom: '5px',
    fontWeight: 'bold'
  },
  subtitle: {
    fontSize: '16px',
    color: '#888',
    marginBottom: '30px'
  },
  loading: {
    textAlign: 'center',
    padding: '100px',
    fontSize: '18px',
    color: '#888'
  },
  emptyState: {
    textAlign: 'center',
    padding: '80px 40px',
    backgroundColor: '#2a2a2a',
    borderRadius: '12px',
    marginTop: '40px'
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '20px'
  },

  // BIG 3 METRICS
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '30px'
  },
  bigCard: {
    backgroundColor: '#2a2a2a',
    padding: '30px',
    borderRadius: '12px',
    textAlign: 'center',
    border: '1px solid #444'
  },
  cardIcon: {
    fontSize: '48px',
    marginBottom: '15px'
  },
  cardLabel: {
    fontSize: '14px',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginBottom: '10px',
    fontWeight: 'bold'
  },
  cardValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    marginBottom: '8px'
  },
  cardSubtext: {
    fontSize: '13px',
    color: '#aaa'
  },

  // ALERTS
  alertsSection: {
    marginBottom: '30px'
  },
  sectionTitle: {
    fontSize: '20px',
    marginBottom: '15px',
    fontWeight: 'bold'
  },
  alert: {
    backgroundColor: '#2a2a2a',
    padding: '15px 20px',
    borderRadius: '8px',
    marginBottom: '10px',
    borderLeft: '4px solid',
    fontSize: '14px'
  },

  // CHART
  chartSection: {
    marginBottom: '30px'
  },
  chartCard: {
    backgroundColor: '#2a2a2a',
    padding: '20px',
    borderRadius: '12px',
    border: '1px solid #444'
  },
  chartHelp: {
    textAlign: 'center',
    marginTop: '15px',
    fontSize: '13px',
    color: '#888'
  },

  // TABLE
  tableSection: {
    marginBottom: '30px'
  },
  tableCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: '12px',
    border: '1px solid #444',
    overflow: 'hidden'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  th: {
    padding: '15px',
    textAlign: 'left',
    fontSize: '13px',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    color: '#888',
    backgroundColor: '#333',
    borderBottom: '2px solid #444'
  },
  tr: {
    borderBottom: '1px solid #333'
  },
  td: {
    padding: '15px',
    fontSize: '14px'
  }
};

export default SimpleTherapistDashboard;
