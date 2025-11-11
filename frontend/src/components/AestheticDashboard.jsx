import React, { useState, useEffect } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts';
import { api } from '../services/api';

const AestheticDashboard = () => {
  const [sessions, setSessions] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('week');
  const [hoveredCard, setHoveredCard] = useState(null);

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
      return sessions;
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
        trend: 'stable',
        weekStreak: 0
      };
    }

    const totalReps = filteredSessions.reduce((sum, s) => sum + s.reps, 0);
    const validReps = filteredSessions.reduce((sum, s) => sum + (s.valid_reps || s.reps), 0);
    const qualityScore = totalReps > 0 ? (validReps / totalReps) * 100 : 0;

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

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weekSessions = sessions.filter(s => new Date(s.timestamp) >= sevenDaysAgo);
    const adherenceRate = (weekSessions.length / 3) * 100;

    const totalSessions = filteredSessions.length;
    const avgDuration = filteredSessions.reduce((sum, s) => sum + s.duration_sec, 0) / totalSessions;

    // Calculate streak
    let weekStreak = 0;
    const sortedSessions = [...sessions].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    for (let i = 0; i < sortedSessions.length; i++) {
      const sessionDate = new Date(sortedSessions[i].timestamp);
      const daysDiff = Math.floor((new Date() - sessionDate) / (1000 * 60 * 60 * 24));
      if (daysDiff <= 7 * (weekStreak + 1)) {
        weekStreak++;
      } else {
        break;
      }
    }

    return {
      qualityScore,
      progressRate,
      adherenceRate: Math.min(adherenceRate, 100),
      totalSessions,
      totalReps,
      avgDuration,
      trend,
      weekStreak: Math.floor(weekStreak / 3)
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

  const getRadialData = (value, color) => {
    return [{
      name: 'Progress',
      value: value,
      fill: color
    }];
  };

  const metrics = calculateMetrics();
  const chartData = getChartData();

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingContainer}>
          <div style={styles.loadingRing}>
            <div style={styles.loadingRingInner}></div>
          </div>
          <div style={styles.loadingText}>Loading Analytics</div>
        </div>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.emptyState}>
          <div style={styles.emptyGradient}></div>
          <div style={styles.emptyContent}>
            <div style={styles.emptyTitle}>No Sessions Yet</div>
            <div style={styles.emptyText}>Start exercising to see beautiful analytics here</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Decorative Background Elements */}
      <div style={styles.bgGradient1}></div>
      <div style={styles.bgGradient2}></div>

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.headerBadge}>Analytics Dashboard</div>
          <h1 style={styles.pageTitle}>Patient Progress</h1>
          <p style={styles.pageSubtitle}>Comprehensive therapy insights and metrics</p>
        </div>

        <div style={styles.periodSelector}>
          {[
            { value: 'week', label: '7 Days' },
            { value: 'month', label: '30 Days' },
            { value: 'all', label: 'All Time' }
          ].map(period => (
            <button
              key={period.value}
              onClick={() => setSelectedPeriod(period.value)}
              style={{
                ...styles.periodButton,
                ...(selectedPeriod === period.value ? styles.periodButtonActive : {})
              }}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Metrics - Large Featured Cards */}
      <div style={styles.heroMetrics}>
        {/* Quality Score - Large Card */}
        <div
          style={{
            ...styles.heroCard,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
          }}
          onMouseEnter={() => setHoveredCard('quality')}
          onMouseLeave={() => setHoveredCard(null)}
        >
          <div style={styles.heroCardContent}>
            <div style={styles.heroLabel}>Form Quality</div>
            <div style={styles.heroValue}>{metrics.qualityScore.toFixed(1)}%</div>
            <div style={styles.heroSubtext}>
              {metrics.qualityScore >= 80 ? 'Excellent Performance' :
               metrics.qualityScore >= 60 ? 'Good Progress' : 'Needs Focus'}
            </div>
          </div>
          <div style={styles.heroChart}>
            <ResponsiveContainer width={140} height={140}>
              <RadialBarChart
                innerRadius="70%"
                outerRadius="100%"
                data={getRadialData(metrics.qualityScore, '#ffffff')}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar
                  background={{ fill: 'rgba(255,255,255,0.2)' }}
                  dataKey="value"
                  cornerRadius={10}
                  fill="#ffffff"
                />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Progress & Adherence */}
        <div style={styles.heroStack}>
          <div
            style={{
              ...styles.stackCard,
              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
            }}
            onMouseEnter={() => setHoveredCard('progress')}
            onMouseLeave={() => setHoveredCard(null)}
          >
            <div style={styles.stackLabel}>Progress Rate</div>
            <div style={styles.stackValue}>
              {metrics.progressRate > 0 ? '+' : ''}{metrics.progressRate.toFixed(1)}°
            </div>
            <div style={styles.stackSubtext}>
              {metrics.trend === 'improving' ? 'Trending Up' :
               metrics.trend === 'declining' ? 'Needs Attention' : 'Stable Range'}
            </div>
          </div>

          <div
            style={{
              ...styles.stackCard,
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
            }}
            onMouseEnter={() => setHoveredCard('adherence')}
            onMouseLeave={() => setHoveredCard(null)}
          >
            <div style={styles.stackLabel}>Adherence</div>
            <div style={styles.stackValue}>{metrics.adherenceRate.toFixed(0)}%</div>
            <div style={styles.stackSubtext}>
              {sessions.filter(s => new Date(s.timestamp) >= new Date(Date.now() - 7*24*60*60*1000)).length}/3 This Week
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIcon} style={{background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'}}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M9 11l3 3L22 4" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" stroke="white" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div style={styles.statLabel}>Total Sessions</div>
          <div style={styles.statValue}>{metrics.totalSessions}</div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIcon} style={{background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'}}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2"/>
              <path d="M12 6v6l4 2" stroke="white" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div style={styles.statLabel}>Avg Duration</div>
          <div style={styles.statValue}>{Math.floor(metrics.avgDuration / 60)}m</div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIcon} style={{background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'}}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div style={styles.statLabel}>Week Streak</div>
          <div style={styles.statValue}>{metrics.weekStreak}</div>
        </div>

        <div style={styles.statCard}>
          <div style={styles.statIcon} style={{background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)'}}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div style={styles.statLabel}>Total Reps</div>
          <div style={styles.statValue}>{metrics.totalReps}</div>
        </div>
      </div>

      {/* Chart Section */}
      <div style={styles.chartSection}>
        <div style={styles.chartCard}>
          <div style={styles.chartHeader}>
            <div>
              <div style={styles.chartTitle}>Range of Motion Progress</div>
              <div style={styles.chartSubtitle}>Session-by-session improvement tracking</div>
            </div>
          </div>

          <div style={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={360}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRom" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#667eea" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#764ba2" stopOpacity={0.05}/>
                  </linearGradient>
                  <filter id="shadow">
                    <feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="#667eea" floodOpacity="0.3"/>
                  </filter>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#8E8E93"
                  style={{ fontSize: '12px', fontWeight: '500' }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#8E8E93"
                  style={{ fontSize: '12px', fontWeight: '500' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(10px)',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                    padding: '12px 16px'
                  }}
                  labelStyle={{ color: '#000', fontWeight: '600', marginBottom: '4px' }}
                />
                <Area
                  type="monotone"
                  dataKey="rom"
                  stroke="#667eea"
                  strokeWidth={3}
                  fill="url(#colorRom)"
                  filter="url(#shadow)"
                  name="ROM (degrees)"
                  dot={{
                    r: 5,
                    fill: '#667eea',
                    strokeWidth: 2,
                    stroke: '#fff'
                  }}
                  activeDot={{
                    r: 7,
                    fill: '#667eea',
                    strokeWidth: 3,
                    stroke: '#fff'
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Session History */}
      <div style={styles.tableSection}>
        <div style={styles.tableTitleContainer}>
          <div style={styles.tableTitle}>Recent Activity</div>
          <div style={styles.tableSubtitle}>Your latest exercise sessions</div>
        </div>

        <div style={styles.tableCard}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Exercise</th>
                <th style={styles.th}>Reps</th>
                <th style={styles.th}>Quality</th>
                <th style={styles.th}>Duration</th>
                <th style={styles.th}>Side</th>
              </tr>
            </thead>
            <tbody>
              {sessions.slice(-8).reverse().map((session, idx) => {
                const quality = ((session.valid_reps || session.reps) / session.reps) * 100;

                return (
                  <tr key={idx} style={styles.tr}>
                    <td style={styles.td}>
                      <div style={styles.dateCell}>
                        {new Date(session.timestamp).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                    </td>
                    <td style={styles.td}>
                      <div style={styles.exerciseCell}>
                        {getExerciseName(session.exercise)}
                      </div>
                    </td>
                    <td style={styles.td}>
                      <div style={styles.repsCell}>
                        {session.valid_reps || session.reps}/{session.reps}
                      </div>
                    </td>
                    <td style={styles.td}>
                      <div style={{
                        ...styles.qualityBadge,
                        background: quality >= 80
                          ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                          : quality >= 60
                          ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
                          : 'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)'
                      }}>
                        {quality.toFixed(0)}%
                      </div>
                    </td>
                    <td style={styles.td}>
                      <div style={styles.durationCell}>
                        {Math.floor(session.duration_sec / 60)}:{String(session.duration_sec % 60).padStart(2, '0')}
                      </div>
                    </td>
                    <td style={styles.td}>
                      <div style={styles.sideBadge}>
                        {(session.active_side || 'right')[0].toUpperCase()}
                      </div>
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
    background: 'linear-gradient(to bottom, #fafafa 0%, #f0f0f5 100%)',
    padding: '40px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
    position: 'relative',
    overflow: 'hidden'
  },

  // Background Decorations
  bgGradient1: {
    position: 'fixed',
    top: '-20%',
    right: '-10%',
    width: '800px',
    height: '800px',
    background: 'radial-gradient(circle, rgba(102,126,234,0.08) 0%, transparent 70%)',
    borderRadius: '50%',
    pointerEvents: 'none',
    zIndex: 0
  },
  bgGradient2: {
    position: 'fixed',
    bottom: '-30%',
    left: '-15%',
    width: '900px',
    height: '900px',
    background: 'radial-gradient(circle, rgba(245,87,108,0.06) 0%, transparent 70%)',
    borderRadius: '50%',
    pointerEvents: 'none',
    zIndex: 0
  },

  // Loading
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '70vh',
    gap: '24px'
  },
  loadingRing: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    border: '4px solid rgba(102, 126, 234, 0.2)',
    borderTopColor: '#667eea',
    animation: 'spin 1s linear infinite',
    position: 'relative'
  },
  loadingRingInner: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    border: '3px solid rgba(118, 75, 162, 0.3)',
    borderTopColor: '#764ba2',
    animation: 'spin 0.8s linear infinite reverse'
  },
  loadingText: {
    color: '#667eea',
    fontSize: '16px',
    fontWeight: '600',
    letterSpacing: '0.5px'
  },

  // Empty State
  emptyState: {
    position: 'relative',
    background: 'white',
    borderRadius: '24px',
    padding: '120px 60px',
    textAlign: 'center',
    boxShadow: '0 20px 60px rgba(0,0,0,0.05)',
    overflow: 'hidden',
    marginTop: '60px'
  },
  emptyGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '200px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    opacity: 0.1
  },
  emptyContent: {
    position: 'relative',
    zIndex: 1
  },
  emptyTitle: {
    fontSize: '32px',
    fontWeight: '700',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    marginBottom: '12px'
  },
  emptyText: {
    fontSize: '16px',
    color: '#8E8E93',
    lineHeight: '1.6'
  },

  // Header
  header: {
    position: 'relative',
    zIndex: 1,
    marginBottom: '48px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  headerContent: {
    flex: 1
  },
  headerBadge: {
    display: 'inline-block',
    padding: '6px 16px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    letterSpacing: '0.5px',
    marginBottom: '16px',
    textTransform: 'uppercase'
  },
  pageTitle: {
    fontSize: '48px',
    fontWeight: '800',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    margin: '0 0 8px 0',
    letterSpacing: '-1.5px'
  },
  pageSubtitle: {
    fontSize: '18px',
    color: '#8E8E93',
    margin: 0,
    fontWeight: '400'
  },

  // Period Selector
  periodSelector: {
    display: 'flex',
    gap: '8px',
    background: 'white',
    padding: '6px',
    borderRadius: '16px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.06)'
  },
  periodButton: {
    padding: '10px 20px',
    border: 'none',
    background: 'transparent',
    color: '#8E8E93',
    fontSize: '14px',
    fontWeight: '600',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    fontFamily: 'inherit'
  },
  periodButtonActive: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
  },

  // Hero Metrics
  heroMetrics: {
    position: 'relative',
    zIndex: 1,
    display: 'grid',
    gridTemplateColumns: '1.5fr 1fr',
    gap: '24px',
    marginBottom: '32px'
  },
  heroCard: {
    borderRadius: '24px',
    padding: '40px',
    color: 'white',
    boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s',
    cursor: 'default',
    overflow: 'hidden',
    position: 'relative'
  },
  heroCardContent: {
    flex: 1,
    zIndex: 1
  },
  heroLabel: {
    fontSize: '14px',
    fontWeight: '600',
    opacity: 0.9,
    letterSpacing: '1px',
    textTransform: 'uppercase',
    marginBottom: '12px'
  },
  heroValue: {
    fontSize: '64px',
    fontWeight: '800',
    lineHeight: 1,
    marginBottom: '12px',
    letterSpacing: '-2px'
  },
  heroSubtext: {
    fontSize: '16px',
    opacity: 0.9,
    fontWeight: '500'
  },
  heroChart: {
    position: 'relative',
    zIndex: 1
  },

  // Stack Cards
  heroStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  stackCard: {
    borderRadius: '20px',
    padding: '28px 32px',
    color: 'white',
    boxShadow: '0 12px 40px rgba(0,0,0,0.12)',
    transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s',
    cursor: 'default'
  },
  stackLabel: {
    fontSize: '13px',
    fontWeight: '600',
    opacity: 0.9,
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    marginBottom: '8px'
  },
  stackValue: {
    fontSize: '42px',
    fontWeight: '800',
    lineHeight: 1,
    marginBottom: '6px',
    letterSpacing: '-1px'
  },
  stackSubtext: {
    fontSize: '14px',
    opacity: 0.9,
    fontWeight: '500'
  },

  // Stats Grid
  statsGrid: {
    position: 'relative',
    zIndex: 1,
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '32px'
  },
  statCard: {
    background: 'white',
    borderRadius: '20px',
    padding: '24px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
    transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s',
    cursor: 'default'
  },
  statIcon: {
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '16px',
    boxShadow: '0 4px 16px rgba(0,0,0,0.1)'
  },
  statLabel: {
    fontSize: '13px',
    color: '#8E8E93',
    fontWeight: '600',
    marginBottom: '8px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  statValue: {
    fontSize: '32px',
    fontWeight: '800',
    color: '#000',
    letterSpacing: '-0.5px'
  },

  // Chart
  chartSection: {
    position: 'relative',
    zIndex: 1,
    marginBottom: '32px'
  },
  chartCard: {
    background: 'white',
    borderRadius: '24px',
    padding: '32px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.06)'
  },
  chartHeader: {
    marginBottom: '32px'
  },
  chartTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#000',
    marginBottom: '6px',
    letterSpacing: '-0.5px'
  },
  chartSubtitle: {
    fontSize: '15px',
    color: '#8E8E93',
    fontWeight: '500'
  },
  chartContainer: {
    marginTop: '24px'
  },

  // Table
  tableSection: {
    position: 'relative',
    zIndex: 1
  },
  tableTitleContainer: {
    marginBottom: '20px'
  },
  tableTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#000',
    marginBottom: '6px',
    letterSpacing: '-0.5px'
  },
  tableSubtitle: {
    fontSize: '15px',
    color: '#8E8E93',
    fontWeight: '500'
  },
  tableCard: {
    background: 'white',
    borderRadius: '20px',
    overflow: 'hidden',
    boxShadow: '0 8px 32px rgba(0,0,0,0.06)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  th: {
    padding: '20px 24px',
    textAlign: 'left',
    fontSize: '12px',
    fontWeight: '700',
    color: '#8E8E93',
    background: '#fafafa',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    borderBottom: '1px solid #f0f0f0'
  },
  tr: {
    borderBottom: '1px solid #f5f5f5',
    transition: 'background-color 0.2s'
  },
  td: {
    padding: '20px 24px'
  },
  dateCell: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#000'
  },
  exerciseCell: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#000'
  },
  repsCell: {
    fontSize: '15px',
    fontWeight: '700',
    color: '#667eea',
    fontVariantNumeric: 'tabular-nums'
  },
  qualityBadge: {
    display: 'inline-block',
    padding: '6px 14px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: '700',
    color: 'white',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  durationCell: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#8E8E93',
    fontVariantNumeric: 'tabular-nums'
  },
  sideBadge: {
    width: '32px',
    height: '32px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: '800',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
  }
};

// Add animations
const styleSheet = document.styleSheets[0];
if (styleSheet) {
  styleSheet.insertRule(`
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `, styleSheet.cssRules.length);
}

// Add hover effects dynamically
const hoverStyles = `
  .hero-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 28px 80px rgba(0,0,0,0.2);
  }
  .stat-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 32px rgba(0,0,0,0.08);
  }
  table tbody tr:hover {
    background-color: #fafafa;
  }
`;

export default AestheticDashboard;
