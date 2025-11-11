import cv2
import mediapipe as mp
from utils import calculate_angle

class PoseDetector:
    def __init__(self):
        self.mp_pose = mp.solutions.pose
        self.pose = self.mp_pose.Pose(
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        self.mp_drawing = mp.solutions.drawing_utils

    def get_pose(self, frame):
        """Process frame and return landmarks"""
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.pose.process(frame_rgb)
        return results

    def draw_landmarks(self, frame, results):
        """Draw pose skeleton on frame"""
        if results.pose_landmarks:
            self.mp_drawing.draw_landmarks(
                frame,
                results.pose_landmarks,
                self.mp_pose.POSE_CONNECTIONS
            )
        return frame

    def get_joint_angle(self, landmarks, joint_name):
        """Calculate angle for specific joint"""
        if not landmarks:
            return None

        h, w = 1, 1  # Normalized coordinates

        # Map joint names to MediaPipe landmark indices
        if joint_name == "shoulder":
            # Right shoulder: hip-shoulder-elbow
            p1 = [landmarks[24].x, landmarks[24].y]  # Right hip
            p2 = [landmarks[12].x, landmarks[12].y]  # Right shoulder
            p3 = [landmarks[14].x, landmarks[14].y]  # Right elbow

        elif joint_name == "knee":
            # Right knee: hip-knee-ankle
            p1 = [landmarks[24].x, landmarks[24].y]  # Right hip
            p2 = [landmarks[26].x, landmarks[26].y]  # Right knee
            p3 = [landmarks[28].x, landmarks[28].y]  # Right ankle

        elif joint_name == "hip":
            # Right hip: shoulder-hip-knee
            p1 = [landmarks[12].x, landmarks[12].y]  # Right shoulder
            p2 = [landmarks[24].x, landmarks[24].y]  # Right hip
            p3 = [landmarks[26].x, landmarks[26].y]  # Right knee
        else:
            return None

        angle = calculate_angle(p1, p2, p3)
        return angle

    def get_landmark_coords(self, landmarks, idx, frame_shape):
        """Get pixel coordinates of landmark"""
        h, w = frame_shape[:2]
        x = int(landmarks[idx].x * w)
        y = int(landmarks[idx].y * h)
        return (x, y)
