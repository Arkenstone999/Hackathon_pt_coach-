import React, { useState, useEffect, useRef } from 'react';
import WebcamCapture from './WebcamCapture';
import { api } from '../services/api';

const ExerciseSession = () => {
  const [exercises, setExercises] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [repCount, setRepCount] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [poseData, setPoseData] = useState(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [angleLog, setAngleLog] = useState({ shoulder: [], knee: [], hip: [] });
  const [validRepsCount, setValidRepsCount] = useState(0);
  const [formLog, setFormLog] = useState([]); // Track form correctness over time
  const [activeSide, setActiveSide] = useState('right');

  const wsRef = useRef(null);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      const data = await api.getExercises();
      setExercises(data);
      if (data.length > 0) {
        setSelectedExercise(data[0]);
      }
    } catch (error) {
      console.error('Failed to load exercises:', error);
    }
  };

  const handleStartSession = () => {
    setSessionActive(true);
    setRepCount(0);
    setValidRepsCount(0);
    setSessionStartTime(Date.now());
    setAngleLog({ shoulder: [], knee: [], hip: [] });
    setFormLog([]);
    setActiveSide('right');

    wsRef.current = api.connectPoseWebSocket(
      (data) => {
        setPoseData(data);
        setIsCorrect(data.is_correct);
        setFeedback(data.feedback);

        // Track active side
        if (data.active_side) {
          setActiveSide(data.active_side);
        }

        // Track form correctness over time
        setFormLog((prev) => [...prev, data.is_correct]);

        // Track reps - distinguish between valid and total
        if (data.rep_detected > 0) {
          setRepCount((prev) => prev + data.rep_detected);
          // Count as valid rep if in_end_position (meaning full cycle completed properly)
          if (data.in_end_position) {
            setValidRepsCount((prev) => prev + data.rep_detected);
          }
        }

        if (data.angles) {
          setAngleLog((prev) => ({
            shoulder: data.angles.shoulder ? [...prev.shoulder, data.angles.shoulder] : prev.shoulder,
            knee: data.angles.knee ? [...prev.knee, data.angles.knee] : prev.knee,
            hip: data.angles.hip ? [...prev.hip, data.angles.hip] : prev.hip
          }));
        }
      },
      (error) => {
        console.error('WebSocket error:', error);
      }
    );
  };

  const handleEndSession = async () => {
    const duration = Math.floor((Date.now() - sessionStartTime) / 1000);

    // Calculate best and worst angles from all joints
    const allAngles = [...angleLog.shoulder, ...angleLog.knee, ...angleLog.hip].filter(a => a > 0);
    const bestAngle = allAngles.length > 0 ? Math.max(...allAngles) : 0;
    const worstAngle = allAngles.length > 0 ? Math.min(...allAngles) : 0;

    // Calculate form percentage
    const formPercentage = formLog.length > 0
      ? (formLog.filter(f => f).length / formLog.length) * 100
      : 0;

    const sessionData = {
      exercise: selectedExercise.id,
      reps: repCount,
      avg_shoulder_angle: angleLog.shoulder.length > 0
        ? angleLog.shoulder.reduce((a, b) => a + b, 0) / angleLog.shoulder.length
        : 0,
      avg_knee_angle: angleLog.knee.length > 0
        ? angleLog.knee.reduce((a, b) => a + b, 0) / angleLog.knee.length
        : 0,
      avg_hip_angle: angleLog.hip.length > 0
        ? angleLog.hip.reduce((a, b) => a + b, 0) / angleLog.hip.length
        : 0,
      duration_sec: duration,
      valid_reps: validRepsCount,
      best_angle: bestAngle,
      worst_angle: worstAngle,
      form_percentage: formPercentage,
      active_side: activeSide
    };

    try {
      await api.saveSession(sessionData);
      alert(`Session saved: ${repCount} reps in ${duration}s`);
    } catch (error) {
      console.error('Failed to save session:', error);
      alert('Failed to save session');
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setSessionActive(false);
    setPoseData(null);
  };

  const handleFrame = (imageSrc) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && selectedExercise) {
      const message = {
        type: 'frame',
        data: imageSrc,
        exercise: selectedExercise.id
      };
      wsRef.current.send(JSON.stringify(message));
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.sidebar}>
        <h2 style={styles.title}>Exercise Session</h2>

        <div style={styles.section}>
          <label style={styles.label}>Select Exercise:</label>
          <select
            value={selectedExercise?.id || ''}
            onChange={(e) => {
              const ex = exercises.find((ex) => ex.id === e.target.value);
              setSelectedExercise(ex);
            }}
            style={styles.select}
            disabled={sessionActive}
          >
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>

        {selectedExercise && (
          <div style={styles.section}>
            <h3 style={styles.subtitle}>{selectedExercise.name}</h3>
            <p style={styles.description}>{selectedExercise.description}</p>
            <p style={styles.difficulty}>Difficulty: {selectedExercise.difficulty}</p>

            <h4 style={styles.subtitle}>Instructions:</h4>
            <ol style={styles.list}>
              {selectedExercise.instructions.map((instruction, idx) => (
                <li key={idx} style={styles.listItem}>{instruction}</li>
              ))}
            </ol>

            <h4 style={styles.subtitle}>Common Errors:</h4>
            <ul style={styles.list}>
              {selectedExercise.common_errors.map((error, idx) => (
                <li key={idx} style={styles.listItem}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={styles.buttonGroup}>
          <button
            onClick={handleStartSession}
            disabled={sessionActive}
            style={{
              ...styles.button,
              ...styles.startButton,
              ...(sessionActive ? styles.buttonDisabled : {})
            }}
          >
            Start Session
          </button>
          <button
            onClick={handleEndSession}
            disabled={!sessionActive}
            style={{
              ...styles.button,
              ...styles.endButton,
              ...(!sessionActive ? styles.buttonDisabled : {})
            }}
          >
            End Session
          </button>
        </div>
      </div>

      <div style={styles.mainContent}>
        <div style={styles.videoContainer}>
          {sessionActive ? (
            <WebcamCapture
              onFrame={handleFrame}
              poseData={poseData}
              isCorrect={isCorrect}
              feedback={feedback}
              repCount={repCount}
            />
          ) : (
            <div style={styles.placeholder}>
              Click Start Session to begin exercising
            </div>
          )}
        </div>

        {sessionActive && (
          <div style={styles.metricsPanel}>
            <div style={styles.metric}>
              <div style={styles.metricLabel}>Repetitions</div>
              <div style={styles.metricValue}>{repCount}</div>
            </div>

            <div style={styles.metric}>
              <div style={styles.metricLabel}>Status</div>
              <div style={{
                ...styles.metricValue,
                color: isCorrect ? '#00ff00' : '#ff0000'
              }}>
                {isCorrect ? 'Correct' : 'Incorrect'}
              </div>
            </div>

            <div style={styles.metric}>
              <div style={styles.metricLabel}>Feedback</div>
              <div style={styles.feedbackText}>{feedback}</div>
            </div>

            {poseData && poseData.angles && (
              <div style={styles.metric}>
                <div style={styles.metricLabel}>Current Angles</div>
                <div style={styles.anglesList}>
                  {Object.entries(poseData.angles).map(([joint, angle]) => (
                    angle !== null && (
                      <div key={joint} style={styles.angleItem}>
                        {joint.charAt(0).toUpperCase() + joint.slice(1)}: {angle.toFixed(0)}°
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    height: '100vh',
    backgroundColor: '#1a1a1a',
    color: '#ffffff'
  },
  sidebar: {
    width: '300px',
    padding: '20px',
    backgroundColor: '#2a2a2a',
    overflowY: 'auto',
    borderRight: '1px solid #444'
  },
  mainContent: {
    flex: 1,
    padding: '20px',
    overflowY: 'auto'
  },
  title: {
    fontSize: '24px',
    marginBottom: '20px',
    fontWeight: 'bold'
  },
  subtitle: {
    fontSize: '18px',
    marginTop: '15px',
    marginBottom: '10px',
    fontWeight: 'bold'
  },
  section: {
    marginBottom: '20px'
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    fontWeight: 'bold'
  },
  select: {
    width: '100%',
    padding: '10px',
    backgroundColor: '#3a3a3a',
    color: '#ffffff',
    border: '1px solid #555',
    borderRadius: '5px',
    fontSize: '14px'
  },
  description: {
    fontSize: '14px',
    lineHeight: '1.6',
    marginBottom: '10px',
    color: '#cccccc'
  },
  difficulty: {
    fontSize: '13px',
    color: '#888',
    marginBottom: '10px'
  },
  list: {
    paddingLeft: '20px',
    marginTop: '8px'
  },
  listItem: {
    fontSize: '14px',
    marginBottom: '6px',
    lineHeight: '1.5',
    color: '#cccccc'
  },
  buttonGroup: {
    display: 'flex',
    gap: '10px',
    marginTop: '20px'
  },
  button: {
    flex: 1,
    padding: '12px',
    border: 'none',
    borderRadius: '5px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'background-color 0.3s'
  },
  startButton: {
    backgroundColor: '#00aa00',
    color: '#ffffff'
  },
  endButton: {
    backgroundColor: '#cc0000',
    color: '#ffffff'
  },
  buttonDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed'
  },
  videoContainer: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '20px'
  },
  placeholder: {
    width: '640px',
    height: '480px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2a2a2a',
    border: '2px dashed #555',
    borderRadius: '8px',
    fontSize: '16px',
    color: '#888'
  },
  metricsPanel: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginTop: '20px'
  },
  metric: {
    backgroundColor: '#2a2a2a',
    padding: '20px',
    borderRadius: '8px',
    border: '1px solid #444'
  },
  metricLabel: {
    fontSize: '14px',
    color: '#888',
    marginBottom: '10px',
    textTransform: 'uppercase',
    fontWeight: 'bold'
  },
  metricValue: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#ffffff'
  },
  feedbackText: {
    fontSize: '14px',
    lineHeight: '1.5',
    color: '#ffffff'
  },
  anglesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  angleItem: {
    fontSize: '14px',
    padding: '8px',
    backgroundColor: '#3a3a3a',
    borderRadius: '5px',
    color: '#ffffff'
  }
};

export default ExerciseSession;
