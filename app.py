import streamlit as st
import cv2
import time
import os
import pandas as pd
from datetime import datetime
from pose_detector import PoseDetector
from validator import ExerciseValidator
from Exercise_Standard import EXERCISES

# Page config
st.set_page_config(page_title="PT Coach", layout="wide")

# Initialize session state
if 'session_active' not in st.session_state:
    st.session_state.session_active = False
if 'rep_count' not in st.session_state:
    st.session_state.rep_count = 0
if 'session_start_time' not in st.session_state:
    st.session_state.session_start_time = None
if 'angle_log' not in st.session_state:
    st.session_state.angle_log = {'shoulder': [], 'knee': [], 'hip': []}

# Create data directory
os.makedirs('data', exist_ok=True)

def save_session(exercise_name, reps, angles, duration):
    """Save session data to CSV"""
    data = {
        'timestamp': [datetime.now().strftime('%Y-%m-%d %H:%M:%S')],
        'exercise': [exercise_name],
        'reps': [reps],
        'avg_shoulder_angle': [sum(angles['shoulder'])/len(angles['shoulder']) if angles['shoulder'] else 0],
        'avg_knee_angle': [sum(angles['knee'])/len(angles['knee']) if angles['knee'] else 0],
        'avg_hip_angle': [sum(angles['hip'])/len(angles['hip']) if angles['hip'] else 0],
        'duration_sec': [duration]
    }
    df = pd.DataFrame(data)

    csv_path = 'data/sessions.csv'
    if os.path.exists(csv_path):
        df.to_csv(csv_path, mode='a', header=False, index=False)
    else:
        df.to_csv(csv_path, index=False)

# Sidebar navigation
page = st.sidebar.radio("Navigation", ["Exercise Session", "Therapist Reports"])

if page == "Exercise Session":
    st.title("Physical Therapy Coach")
    st.markdown("### Real-time Exercise Form Analysis")

    # Exercise selector
    exercise_options = list(EXERCISES.keys())
    exercise_labels = [EXERCISES[key]['name'] for key in exercise_options]
    selected_idx = st.sidebar.selectbox(
        "Select Exercise",
        range(len(exercise_options)),
        format_func=lambda x: exercise_labels[x]
    )
    exercise_key = exercise_options[selected_idx]
    exercise = EXERCISES[exercise_key]

    # Display exercise info
    with st.sidebar.expander("Exercise Instructions"):
        st.markdown(f"**{exercise['name']}**")
        st.write(exercise['description'])
        st.markdown("**Instructions:**")
        for i, instruction in enumerate(exercise['instructions'], 1):
            st.write(f"{i}. {instruction}")
        st.markdown("**Common Errors:**")
        for error in exercise['common_errors']:
            st.write(f"- {error}")

    # Session controls
    col1, col2 = st.sidebar.columns(2)
    with col1:
        if st.button("Start Session", disabled=st.session_state.session_active):
            st.session_state.session_active = True
            st.session_state.rep_count = 0
            st.session_state.session_start_time = time.time()
            st.session_state.angle_log = {'shoulder': [], 'knee': [], 'hip': []}
            st.rerun()

    with col2:
        if st.button("End Session", disabled=not st.session_state.session_active):
            duration = int(time.time() - st.session_state.session_start_time)
            save_session(exercise_key, st.session_state.rep_count, st.session_state.angle_log, duration)
            st.session_state.session_active = False
            st.success(f"Session saved! {st.session_state.rep_count} reps completed in {duration}s")
            st.rerun()

    # Main content
    col_video, col_metrics = st.columns([2, 1])

    with col_metrics:
        st.markdown("### Session Metrics")
        rep_placeholder = st.empty()
        status_placeholder = st.empty()
        feedback_placeholder = st.empty()
        angles_placeholder = st.empty()

    with col_video:
        video_placeholder = st.empty()

    if st.session_state.session_active:
        # Initialize detectors
        detector = PoseDetector()
        validator = ExerciseValidator()

        # Open webcam
        cap = cv2.VideoCapture(0)

        if not cap.isOpened():
            st.error("Cannot access webcam. Please check permissions.")
        else:
            while st.session_state.session_active:
                ret, frame = cap.read()
                if not ret:
                    break

                # Flip frame for mirror effect
                frame = cv2.flip(frame, 1)

                # Get pose
                results = detector.get_pose(frame)

                if results.pose_landmarks:
                    # Draw landmarks
                    frame = detector.draw_landmarks(frame, results)

                    # BILATERAL DETECTION: Calculate angles for both left and right sides
                    bilateral_data = {}
                    current_angles = {}
                    active_side = None

                    for joint in ['shoulder', 'knee', 'hip']:
                        bilateral_angles = detector.get_bilateral_angles(
                            results.pose_landmarks.landmark,
                            joint
                        )
                        bilateral_data[joint] = bilateral_angles

                        # Use the angle from the active side (better visibility)
                        active_side = bilateral_angles['active_side']
                        if active_side:
                            current_angles[joint] = bilateral_angles[active_side]
                        else:
                            current_angles[joint] = bilateral_angles.get('right', None)

                        if current_angles[joint] is not None:
                            st.session_state.angle_log[joint].append(current_angles[joint])

                    # Store active side in validator
                    if active_side:
                        validator.active_side = active_side

                    # Validate form
                    is_correct, feedback, status = validator.check_form(exercise_key, current_angles)

                    # Check start position
                    in_start_position, start_feedback = validator.check_start_position(
                        exercise_key,
                        current_angles
                    )

                    # Check end position
                    in_end_position, end_feedback = validator.check_end_position(
                        exercise_key,
                        current_angles
                    )

                    # Count reps with new start-to-end validation
                    new_rep = validator.count_rep(
                        exercise_key,
                        current_angles,
                        is_correct
                    )
                    st.session_state.rep_count += new_rep

                    # Get state feedback
                    state_feedback = validator.get_current_state_feedback()

                    # Build comprehensive feedback
                    if validator.rep_state == 'waiting_for_start':
                        combined_feedback = start_feedback
                    elif validator.rep_state == 'returning':
                        combined_feedback = end_feedback
                    else:
                        combined_feedback = feedback

                    # Add state information to feedback
                    combined_feedback = f"[{state_feedback}] {combined_feedback}"

                    # Display feedback on frame
                    color = (0, 255, 0) if is_correct else (0, 0, 255)
                    cv2.putText(frame, f"Status: {'CORRECT' if is_correct else 'INCORRECT'}",
                               (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, color, 2)
                    cv2.putText(frame, f"Reps: {st.session_state.rep_count}",
                               (10, 70), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
                    if active_side:
                        cv2.putText(frame, f"Side: {active_side.upper()}",
                                   (10, 110), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 0), 2)
                    cv2.putText(frame, state_feedback,
                               (10, 150), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

                    # Update metrics
                    rep_placeholder.metric("Repetitions", st.session_state.rep_count)
                    status_placeholder.markdown(f"**Status:** {'✅ Correct' if is_correct else '❌ Incorrect'}")
                    feedback_placeholder.info(combined_feedback)

                    # Display current angles with bilateral information
                    angle_text = f"**Current Angles ({active_side.upper() if active_side else 'N/A'} side active):**\n\n"
                    for joint, angle in current_angles.items():
                        if angle is not None:
                            # Show both sides
                            left_angle = bilateral_data[joint]['left']
                            right_angle = bilateral_data[joint]['right']
                            angle_text += f"- {joint.title()}: {angle:.0f}° "
                            angle_text += f"(L: {left_angle:.0f}° / R: {right_angle:.0f}°)\n" if left_angle and right_angle else "\n"
                    angles_placeholder.markdown(angle_text)

                # Show video
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                video_placeholder.image(frame_rgb, channels="RGB", use_container_width=True)

            cap.release()
    else:
        video_placeholder.info("Click 'Start Session' to begin exercising")

elif page == "Therapist Reports":
    st.title("Therapist Dashboard")
    st.markdown("### Patient Progress & Compliance")

    csv_path = 'data/sessions.csv'

    if os.path.exists(csv_path):
        df = pd.read_csv(csv_path)

        if not df.empty:
            # Summary metrics
            col1, col2, col3 = st.columns(3)
            with col1:
                st.metric("Total Sessions", len(df))
            with col2:
                st.metric("Total Reps", df['reps'].sum())
            with col3:
                avg_duration = df['duration_sec'].mean()
                st.metric("Avg Session Duration", f"{avg_duration:.0f}s")

            # Session history table
            st.markdown("### Session History")
            display_df = df.copy()
            display_df['exercise'] = display_df['exercise'].map(
                {k: v['name'] for k, v in EXERCISES.items()}
            )
            st.dataframe(display_df, use_container_width=True)

            # Progress charts
            st.markdown("### Range of Motion Progress")

            df['timestamp'] = pd.to_datetime(df['timestamp'])
            df_sorted = df.sort_values('timestamp')

            for exercise_key in df['exercise'].unique():
                exercise_data = df_sorted[df_sorted['exercise'] == exercise_key]

                st.markdown(f"**{exercise_key}**")

                chart_data = pd.DataFrame({
                    'Date': exercise_data['timestamp'],
                    'Shoulder': exercise_data['avg_shoulder_angle'],
                    'Knee': exercise_data['avg_knee_angle'],
                    'Hip': exercise_data['avg_hip_angle']
                })

                st.line_chart(chart_data.set_index('Date'))

            # Compliance tracking
            st.markdown("### Compliance")
            sessions_this_week = len(df[df['timestamp'] >= (datetime.now() - pd.Timedelta(days=7)).strftime('%Y-%m-%d')])
            prescribed_per_week = 3
            compliance_rate = (sessions_this_week / prescribed_per_week) * 100

            st.progress(min(compliance_rate / 100, 1.0))
            st.write(f"This week: {sessions_this_week}/{prescribed_per_week} sessions ({compliance_rate:.0f}%)")

        else:
            st.info("No session data available yet.")
    else:
        st.info("No sessions recorded yet. Complete an exercise session to see reports here.")
