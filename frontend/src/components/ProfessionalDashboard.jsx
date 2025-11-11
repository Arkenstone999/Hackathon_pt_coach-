import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { api } from '../services/api';

const ProfessionalDashboard = () => {
  const [sessions, setSessions] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('week'); // week, month, all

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

  const getFilteredSessions = () => {
    const now = new Date();
    let cutoffDate = new Date();

    if (selectedPeriod === 'week') {
      cutoffDate.setDate(now.getDate() - 7);
    } else if (selectedPeriod === 'month') {
      cutoffDate.setDate(now.getDate() - 30);
    } else {
      return sessions; // all
    }

    return sessions.filter(s => new Date(s.timestamp) >= cutoffDate);
  };

  const calculateMetrics = () => {
    const filteredSessions = getFilteredSessions();

    if (filteredSessions.length === 0) {
      return {
        qualityScore: 0,
        progressRate: 0,
        adherenceRate: 0,
        totalSessions: 0,
        totalReps: 0,
        avgDuration: 0,
        trend: 'stable'
      };
    }

    // Quality Score
    const totalReps = filteredSessions.reduce((sum, s) => sum + s.reps, 0);
    const validReps = filteredSessions.reduce((sum, s) => sum + (s.valid_reps || s.reps), 0);
    const qualityScore = totalReps > 0 ? (validReps / totalReps) * 100 : 0;

    // Progress Rate (change in ROM over time)
    let progressRate = 0;
    let trend = 'stable';

    if (filteredSessions.length >= 4) {
      const mid = Math.floor(filteredSessions.length / 2);
      const earlyAvg = filteredSessions.slice(0, mid).reduce((sum, s) =>
        sum + (s.avg_shoulder_angle + s.avg_knee_angle + s.avg_hip_angle) / 3, 0
      ) / mid;

      const recentAvg = filteredSessions.slice(mid).reduce((sum, s) =>
        sum + (s.avg_shoulder_angle + s.avg_knee_angle + s.avg_hip_angle) / 3, 0
      ) / (filteredSessions.length - mid);

      progressRate = recentAvg - earlyAvg;

      if (progressRate > 2) trend = 'improving';
      else if (progressRate < -2) trend = 'declining';
    }

    // Adherence (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weekSessions = sessions.filter(s => new Date(s.timestamp) >= sevenDaysAgo);
    const adherenceRate = (weekSessions.length / 3) * 100; // Assuming 3 sessions/week target

    // Other stats
    const totalSessions = filteredSessions.length;
    const avgDuration = filteredSessions.reduce((sum, s) => sum + s.duration_sec, 0) / totalSessions;

    return {
      qualityScore,
      progressRate,
      adherenceRate: Math.min(adherenceRate, 100),
      totalSessions,
      totalReps,
      avgDuration,
      trend
    };
  };

  const getChartData = () => {
    const filtered = getFilteredSessions();
    return filtered.map((session, idx) => ({
      session: idx + 1,
      rom: Math.round((session.avg_shoulder_angle + session.avg_knee_angle + session.avg_hip_angle) / 3),
      quality: Math.round(((session.valid_reps || session.reps) / session.reps) * 100),
      date: new Date(session.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }));
  };

  const getAlerts = () => {
    const alerts = [];
    const metrics = calculateMetrics();

    if (metrics.trend === 'declining') {
      alerts.push({
        severity: 'high',
        title: 'Performance Decline Detected',
        message: 'Range of motion has decreased in recent sessions. Consider reviewing exercise difficulty or checking for pain.'
      });
    }

    if (metrics.qualityScore < 60) {
      alerts.push({
        severity: 'medium',
        title: 'Form Quality Below Target',
        message: `Current form quality is ${metrics.qualityScore.toFixed(0)}%. Patient may need additional coaching or exercise modification.`
      });
    }

    if (metrics.adherenceRate < 50) {
      alerts.push({
        severity: 'medium',
        title: 'Low Session Adherence',
        message: 'Patient has completed fewer sessions than recommended this week. Follow-up recommended.'
      });
    }

    return alerts;
  };

  const metrics = calculateMetrics();
  const chartData = getChartData();
  const alerts = getAlerts();

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingContainer}>
          <div style={styles.loadingSpinner}></div>
          <div style={styles.loadingText}>Loading patient data...</div>
        </div>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.pageTitle}>Patient Analytics</h1>
        </div>
        <div style={styles.emptyState}>
          <div style={styles.emptyStateTitle}>No Data Available</div>
          <div style={styles.emptyStateText}>
            Patient sessions will appear here once exercises are completed.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.pageTitle}>Patient Analytics</h1>
          <p style={styles.pageSubtitle}>Comprehensive therapy progress overview</p>
        </div>

        <div style={styles.periodSelector}>
          {['week', 'month', 'all'].map(period => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              style={{
                ...styles.periodButton,
                ...(selectedPeriod === period ? styles.periodButtonActive : {})
              }}
            >
              {period === 'week' ? 'Last 7 Days' : period === 'month' ? 'Last 30 Days' : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div style={styles.alertsSection}>
          {alerts.map((alert, idx) => (
            <div
              key={idx}
              style={{
                ...styles.alert,
                ...(alert.severity === 'high' ? styles.alertHigh : styles.alertMedium)
              }}
            >
              <div style={styles.alertTitle}>{alert.title}</div>
              <div style={styles.alertMessage}>{alert.message}</div>
            </div>
          ))}
        </div>
      )}

      {/* Key Metrics */}
      <div style={styles.metricsGrid}>
        <div style={styles.metricCard}>
          <div style={styles.metricLabel}>Form Quality</div>
          <div style={styles.metricValue}>{metrics.qualityScore.toFixed(1)}%</div>
          <div style={styles.metricChange}>
            {metrics.qualityScore >= 80 ? 'Excellent execution' :
             metrics.qualityScore >= 60 ? 'Good performance' : 'Needs improvement'}
          </div>
          <div style={styles.progressBarContainer}>
            <div
              style={{
                ...styles.progressBar,
                width: `${metrics.qualityScore}%`,
                backgroundColor: metrics.qualityScore >= 80 ? '#34C759' :
                               metrics.qualityScore >= 60 ? '#FF9500' : '#FF3B30'
              }}
            />
          </div>
        </div>

        <div style={styles.metricCard}>
          <div style={styles.metricLabel}>Progress Trend</div>
          <div style={styles.metricValue}>
            {metrics.progressRate > 0 ? '+' : ''}{metrics.progressRate.toFixed(1)}°
          </div>
          <div style={styles.metricChange}>
            {metrics.trend === 'improving' ? 'ROM increasing' :
             metrics.trend === 'declining' ? 'ROM decreasing' : 'ROM stable'}
          </div>
          <div style={styles.trendIndicator}>
            <div style={{
              ...styles.trendLine,
              backgroundColor: metrics.trend === 'improving' ? '#34C759' :
                             metrics.trend === 'declining' ? '#FF3B30' : '#8E8E93'
            }} />
          </div>
        </div>

        <div style={styles.metricCard}>
          <div style={styles.metricLabel}>Weekly Adherence</div>
          <div style={styles.metricValue}>{metrics.adherenceRate.toFixed(0)}%</div>
          <div style={styles.metricChange}>
            {sessions.filter(s => new Date(s.timestamp) >= new Date(Date.now() - 7*24*60*60*1000)).length} of 3 sessions
          </div>
          <div style={styles.progressBarContainer}>
            <div
              style={{
                ...styles.progressBar,
                width: `${metrics.adherenceRate}%`,
                backgroundColor: metrics.adherenceRate >= 80 ? '#34C759' : '#FF9500'
              }}
            />
          </div>
        </div>

        <div style={styles.metricCard}>
          <div style={styles.metricLabel}>Total Sessions</div>
          <div style={styles.metricValue}>{metrics.totalSessions}</div>
          <div style={styles.metricChange}>
            {Math.floor(metrics.avgDuration / 60)}m average duration
          </div>
        </div>
      </div>

      {/* Chart Section */}
      <div style={styles.chartSection}>
        <div style={styles.chartCard}>
          <div style={styles.chartHeader}>
            <div>
              <div style={styles.chartTitle}>Range of Motion Progress</div>
              <div style={styles.chartSubtitle}>Average ROM across all joints per session</div>
            </div>
          </div>

          <div style={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="romGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#007AFF" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#007AFF" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5EA" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#8E8E93"
                  style={{ fontSize: '12px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display"' }}
                  tickLine={false}
                />
                <YAxis
                  stroke="#8E8E93"
                  style={{ fontSize: '12px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display"' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.98)',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                    padding: '12px 16px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display"'
                  }}
                  labelStyle={{ color: '#000', fontWeight: '600', marginBottom: '4px' }}
                />
                <Area
                  type="monotone"
                  dataKey="rom"
                  stroke="#007AFF"
                  strokeWidth={2.5}
                  fill="url(#romGradient)"
                  name="ROM (degrees)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Session History */}
      <div style={styles.tableSection}>
        <div style={styles.tableTitleContainer}>
          <div style={styles.tableTitle}>Recent Sessions</div>
          <div style={styles.tableSubtitle}>Last {Math.min(sessions.length, 10)} exercise sessions</div>
        </div>

        <div style={styles.tableCard}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Exercise</th>
                <th style={styles.th}>Repetitions</th>
                <th style={styles.th}>Form Quality</th>
                <th style={styles.th}>Duration</th>
                <th style={styles.th}>Side</th>
              </tr>
            </thead>
            <tbody>
              {sessions.slice(-10).reverse().map((session, idx) => {
                const quality = ((session.valid_reps || session.reps) / session.reps) * 100;
                const qualityColor = quality >= 80 ? '#34C759' : quality >= 60 ? '#FF9500' : '#FF3B30';

                return (
                  <tr key={idx} style={styles.tr}>
                    <td style={styles.td}>
                      {new Date(session.timestamp).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </td>
                    <td style={{...styles.td, fontWeight: '500'}}>
                      {getExerciseName(session.exercise)}
                    </td>
                    <td style={styles.td}>
                      <span style={styles.repsText}>
                        {session.valid_reps || session.reps}/{session.reps}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <div style={styles.qualityBadge}>
                        <div
                          style={{
                            ...styles.qualityDot,
                            backgroundColor: qualityColor
                          }}
                        />
                        <span style={{ color: qualityColor, fontWeight: '500' }}>
                          {quality.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td style={styles.td}>
                      {Math.floor(session.duration_sec / 60)}m {session.duration_sec % 60}s
                    </td>
                    <td style={styles.td}>
                      <span style={styles.sideBadge}>
                        {(session.active_side || 'right').toUpperCase()}
                      </span>
                    </td>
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
    minHeight: '100vh',
    backgroundColor: '#F2F2F7',
    padding: '32px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Arial, sans-serif'
  },

  // Loading
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '60vh',
    gap: '20px'
  },
  loadingSpinner: {
    width: '40px',
    height: '40px',
    border: '3px solid #E5E5EA',
    borderTopColor: '#007AFF',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  loadingText: {
    color: '#8E8E93',
    fontSize: '15px',
    fontWeight: '400'
  },

  // Header
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '32px'
  },
  pageTitle: {
    fontSize: '34px',
    fontWeight: '700',
    color: '#000',
    margin: 0,
    letterSpacing: '-0.5px'
  },
  pageSubtitle: {
    fontSize: '15px',
    color: '#8E8E93',
    margin: '4px 0 0 0',
    fontWeight: '400'
  },

  // Period Selector
  periodSelector: {
    display: 'flex',
    gap: '8px',
    backgroundColor: '#fff',
    padding: '4px',
    borderRadius: '10px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
  },
  periodButton: {
    padding: '8px 16px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#8E8E93',
    fontSize: '13px',
    fontWeight: '500',
    borderRadius: '7px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontFamily: 'inherit'
  },
  periodButtonActive: {
    backgroundColor: '#007AFF',
    color: '#fff'
  },

  // Empty State
  emptyState: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    padding: '80px 40px',
    textAlign: 'center',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  emptyStateTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#000',
    marginBottom: '8px'
  },
  emptyStateText: {
    fontSize: '15px',
    color: '#8E8E93',
    lineHeight: '1.5'
  },

  // Alerts
  alertsSection: {
    marginBottom: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  alert: {
    padding: '16px 20px',
    borderRadius: '12px',
    borderLeft: '4px solid'
  },
  alertHigh: {
    backgroundColor: '#FFEBEE',
    borderLeftColor: '#FF3B30',
    color: '#C41C14'
  },
  alertMedium: {
    backgroundColor: '#FFF3E0',
    borderLeftColor: '#FF9500',
    color: '#C17100'
  },
  alertTitle: {
    fontSize: '15px',
    fontWeight: '600',
    marginBottom: '4px'
  },
  alertMessage: {
    fontSize: '14px',
    lineHeight: '1.4',
    opacity: 0.9
  },

  // Metrics Grid
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '16px',
    marginBottom: '24px'
  },
  metricCard: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    transition: 'transform 0.2s, box-shadow 0.2s',
    cursor: 'default'
  },
  metricLabel: {
    fontSize: '13px',
    color: '#8E8E93',
    fontWeight: '500',
    marginBottom: '8px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  metricValue: {
    fontSize: '36px',
    fontWeight: '700',
    color: '#000',
    marginBottom: '4px',
    letterSpacing: '-1px'
  },
  metricChange: {
    fontSize: '14px',
    color: '#8E8E93',
    marginBottom: '16px'
  },
  progressBarContainer: {
    height: '4px',
    backgroundColor: '#E5E5EA',
    borderRadius: '2px',
    overflow: 'hidden'
  },
  progressBar: {
    height: '100%',
    borderRadius: '2px',
    transition: 'width 0.6s ease'
  },
  trendIndicator: {
    height: '4px',
    backgroundColor: '#E5E5EA',
    borderRadius: '2px',
    overflow: 'hidden'
  },
  trendLine: {
    height: '100%',
    width: '100%',
    borderRadius: '2px'
  },

  // Chart
  chartSection: {
    marginBottom: '24px'
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  chartHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '24px'
  },
  chartTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#000',
    marginBottom: '4px'
  },
  chartSubtitle: {
    fontSize: '14px',
    color: '#8E8E93'
  },
  chartContainer: {
    marginTop: '16px'
  },

  // Table
  tableSection: {
    marginBottom: '24px'
  },
  tableTitleContainer: {
    marginBottom: '16px'
  },
  tableTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#000',
    marginBottom: '4px'
  },
  tableSubtitle: {
    fontSize: '14px',
    color: '#8E8E93'
  },
  tableCard: {
    backgroundColor: '#fff',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  th: {
    padding: '16px 20px',
    textAlign: 'left',
    fontSize: '13px',
    fontWeight: '600',
    color: '#8E8E93',
    backgroundColor: '#F9F9FB',
    borderBottom: '1px solid #E5E5EA',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  tr: {
    borderBottom: '1px solid #E5E5EA',
    transition: 'background-color 0.15s'
  },
  td: {
    padding: '16px 20px',
    fontSize: '15px',
    color: '#000'
  },
  repsText: {
    fontVariantNumeric: 'tabular-nums'
  },
  qualityBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  qualityDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%'
  },
  sideBadge: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#8E8E93',
    backgroundColor: '#F2F2F7',
    padding: '4px 10px',
    borderRadius: '6px',
    letterSpacing: '0.5px'
  }
};

// Add CSS animation for loading spinner
const styleSheet = document.styleSheets[0];
styleSheet.insertRule(`
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`, styleSheet.cssRules.length);

export default ProfessionalDashboard;
