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

    def get_joint_angle(self, landmarks, joint_name, side='right'):
        """
        Calculate angle for specific joint on specified side

        Args:
            landmarks: MediaPipe pose landmarks
            joint_name: Joint to measure ('shoulder', 'knee', 'hip')
            side: Which side to measure ('left' or 'right')

        Returns:
            Angle in degrees, or None if calculation fails
        """
        if not landmarks:
            return None

        # MediaPipe landmark indices
        # Left side: 11, 13, 15, 23, 25, 27
        # Right side: 12, 14, 16, 24, 26, 28

        if side == 'left':
            shoulder_idx = 11
            elbow_idx = 13
            wrist_idx = 15
            hip_idx = 23
            knee_idx = 25
            ankle_idx = 27
        else:  # right (default)
            shoulder_idx = 12
            elbow_idx = 14
            wrist_idx = 16
            hip_idx = 24
            knee_idx = 26
            ankle_idx = 28

        # Map joint names to landmark triplets
        if joint_name == "shoulder":
            # Shoulder angle: hip-shoulder-elbow
            p1 = [landmarks[hip_idx].x, landmarks[hip_idx].y]
            p2 = [landmarks[shoulder_idx].x, landmarks[shoulder_idx].y]
            p3 = [landmarks[elbow_idx].x, landmarks[elbow_idx].y]

        elif joint_name == "knee":
            # Knee angle: hip-knee-ankle
            p1 = [landmarks[hip_idx].x, landmarks[hip_idx].y]
            p2 = [landmarks[knee_idx].x, landmarks[knee_idx].y]
            p3 = [landmarks[ankle_idx].x, landmarks[ankle_idx].y]

        elif joint_name == "hip":
            # Hip angle: shoulder-hip-knee
            p1 = [landmarks[shoulder_idx].x, landmarks[shoulder_idx].y]
            p2 = [landmarks[hip_idx].x, landmarks[hip_idx].y]
            p3 = [landmarks[knee_idx].x, landmarks[knee_idx].y]
        else:
            return None

        angle = calculate_angle(p1, p2, p3)
        return angle

    def get_bilateral_angles(self, landmarks, joint_name):
        """
        Calculate angles for both left and right sides

        Args:
            landmarks: MediaPipe pose landmarks
            joint_name: Joint to measure

        Returns:
            Dictionary with 'left' and 'right' angles, and 'active_side'
        """
        if not landmarks:
            return {
                'left': None,
                'right': None,
                'active_side': None,
                'left_visibility': 0,
                'right_visibility': 0
            }

        # Calculate angles for both sides
        left_angle = self.get_joint_angle(landmarks, joint_name, side='left')
        right_angle = self.get_joint_angle(landmarks, joint_name, side='right')

        # Get visibility scores to determine which side is more visible/active
        left_vis, right_vis = self.get_side_visibility(landmarks, joint_name)

        # Determine active side based on visibility and movement
        # Prefer the side with better visibility
        if left_vis > right_vis:
            active_side = 'left'
        elif right_vis > left_vis:
            active_side = 'right'
        else:
            # If visibility is equal, prefer right side (default)
            active_side = 'right'

        return {
            'left': left_angle,
            'right': right_angle,
            'active_side': active_side,
            'left_visibility': left_vis,
            'right_visibility': right_vis
        }

    def get_side_visibility(self, landmarks, joint_name):
        """
        Get average visibility score for landmarks on each side

        Args:
            landmarks: MediaPipe pose landmarks
            joint_name: Joint being measured

        Returns:
            Tuple of (left_visibility, right_visibility)
        """
        if not landmarks:
            return 0, 0

        # Define landmarks for each joint
        if joint_name == "shoulder":
            left_indices = [11, 13, 23]  # left shoulder, elbow, hip
            right_indices = [12, 14, 24]  # right shoulder, elbow, hip
        elif joint_name == "knee":
            left_indices = [23, 25, 27]  # left hip, knee, ankle
            right_indices = [24, 26, 28]  # right hip, knee, ankle
        elif joint_name == "hip":
            left_indices = [11, 23, 25]  # left shoulder, hip, knee
            right_indices = [12, 24, 26]  # right shoulder, hip, knee
        else:
            return 0, 0

        # Calculate average visibility for each side
        left_vis = sum(landmarks[i].visibility for i in left_indices) / len(left_indices)
        right_vis = sum(landmarks[i].visibility for i in right_indices) / len(right_indices)

        return left_vis, right_vis

    def get_landmark_coords(self, landmarks, idx, frame_shape):
        """Get pixel coordinates of landmark"""
        h, w = frame_shape[:2]
        x = int(landmarks[idx].x * w)
        y = int(landmarks[idx].y * h)
        return (x, y)
