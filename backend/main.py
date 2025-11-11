from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
import json
import cv2
import numpy as np
import base64
from datetime import datetime
import csv
import os
from pathlib import Path

from pose_detector import PoseDetector
from validator import ExerciseValidator
from Exercise_Standard import EXERCISES

app = FastAPI(title="PT Coach API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = Path("data")
DATA_DIR.mkdir(exist_ok=True)
SESSIONS_FILE = DATA_DIR / "sessions.csv"

detector = PoseDetector()

class SessionData(BaseModel):
    exercise: str
    reps: int
    avg_shoulder_angle: float
    avg_knee_angle: float
    avg_hip_angle: float
    duration_sec: int
    # New fields for better analytics
    valid_reps: Optional[int] = 0  # Reps with good form
    best_angle: Optional[float] = 0.0  # Best ROM achieved
    worst_angle: Optional[float] = 0.0  # Worst ROM achieved
    form_percentage: Optional[float] = 0.0  # % of time in correct form
    active_side: Optional[str] = "right"  # Which side was used

class SessionResponse(BaseModel):
    timestamp: str
    exercise: str
    reps: int
    avg_shoulder_angle: float
    avg_knee_angle: float
    avg_hip_angle: float
    duration_sec: int
    valid_reps: int = 0
    best_angle: float = 0.0
    worst_angle: float = 0.0
    form_percentage: float = 0.0
    active_side: str = "right"

@app.get("/")
def read_root():
    return {"status": "PT Coach API Running", "version": "1.0"}

@app.get("/exercises")
def get_exercises():
    exercises = []
    for key, value in EXERCISES.items():
        exercises.append({
            "id": key,
            "name": value["name"],
            "description": value["description"],
            "difficulty": value["difficulty"],
            "target_joints": value["target_joints"],
            "instructions": value["instructions"],
            "common_errors": value["common_errors"]
        })
    return {"exercises": exercises}

@app.post("/sessions")
def save_session(session: SessionData):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    file_exists = SESSIONS_FILE.exists()

    with open(SESSIONS_FILE, "a", newline="") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow([
                "timestamp", "exercise", "reps",
                "avg_shoulder_angle", "avg_knee_angle", "avg_hip_angle",
                "duration_sec", "valid_reps", "best_angle", "worst_angle",
                "form_percentage", "active_side"
            ])
        writer.writerow([
            timestamp,
            session.exercise,
            session.reps,
            session.avg_shoulder_angle,
            session.avg_knee_angle,
            session.avg_hip_angle,
            session.duration_sec,
            session.valid_reps,
            session.best_angle,
            session.worst_angle,
            session.form_percentage,
            session.active_side
        ])

    return {"status": "success", "timestamp": timestamp}

@app.get("/sessions", response_model=List[SessionResponse])
def get_sessions():
    if not SESSIONS_FILE.exists():
        return []

    sessions = []
    with open(SESSIONS_FILE, "r") as f:
        reader = csv.DictReader(f)
        for row in reader:
            sessions.append(SessionResponse(
                timestamp=row["timestamp"],
                exercise=row["exercise"],
                reps=int(row["reps"]),
                avg_shoulder_angle=float(row["avg_shoulder_angle"]),
                avg_knee_angle=float(row["avg_knee_angle"]),
                avg_hip_angle=float(row["avg_hip_angle"]),
                duration_sec=int(row["duration_sec"]),
                # Handle new fields with defaults for backwards compatibility
                valid_reps=int(row.get("valid_reps", row["reps"])),
                best_angle=float(row.get("best_angle", 0)),
                worst_angle=float(row.get("worst_angle", 0)),
                form_percentage=float(row.get("form_percentage", 100)),
                active_side=row.get("active_side", "right")
            ))

    return sessions

@app.websocket("/ws/pose")
async def websocket_pose_endpoint(websocket: WebSocket):
    await websocket.accept()
    validator = ExerciseValidator()

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message["type"] == "frame":
                frame_data = message["data"]
                exercise_name = message["exercise"]

                img_data = base64.b64decode(frame_data.split(",")[1])
                nparr = np.frombuffer(img_data, np.uint8)
                frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

                results = detector.get_pose(frame)

                if results.pose_landmarks:
                    # BILATERAL DETECTION: Detect angles on both left and right sides
                    bilateral_data = {}
                    current_angles = {}
                    active_side = None

                    for joint in ["shoulder", "knee", "hip"]:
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

                    # Store active side in validator
                    if active_side:
                        validator.active_side = active_side

                    # Check form
                    is_correct, feedback, status = validator.check_form(
                        exercise_name,
                        current_angles
                    )

                    # Check start position
                    in_start_position, start_feedback = validator.check_start_position(
                        exercise_name,
                        current_angles
                    )

                    # Check end position
                    in_end_position, end_feedback = validator.check_end_position(
                        exercise_name,
                        current_angles
                    )

                    # Count reps with new start-to-end validation
                    rep_detected = validator.count_rep(
                        exercise_name,
                        current_angles,
                        is_correct
                    )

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

                    landmarks_list = []
                    for lm in results.pose_landmarks.landmark:
                        landmarks_list.append({
                            "x": lm.x,
                            "y": lm.y,
                            "z": lm.z,
                            "visibility": lm.visibility
                        })

                    response = {
                        "type": "pose_data",
                        "landmarks": landmarks_list,
                        "angles": current_angles,
                        "bilateral_data": bilateral_data,  # Include both sides
                        "active_side": active_side,  # Which side is being used
                        "is_correct": is_correct,
                        "feedback": combined_feedback,
                        "status": status,
                        "rep_detected": rep_detected,
                        "rep_state": validator.rep_state,
                        "in_start_position": in_start_position,
                        "in_end_position": in_end_position
                    }
                else:
                    response = {
                        "type": "pose_data",
                        "landmarks": None,
                        "angles": {},
                        "bilateral_data": {},
                        "active_side": None,
                        "is_correct": False,
                        "feedback": "No pose detected - stand in view of camera",
                        "status": "no_pose",
                        "rep_detected": 0,
                        "rep_state": "waiting_for_start",
                        "in_start_position": False,
                        "in_end_position": False
                    }

                await websocket.send_text(json.dumps(response))

    except WebSocketDisconnect:
        print("WebSocket disconnected")
    except Exception as e:
        print(f"Error in WebSocket: {e}")
        await websocket.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
