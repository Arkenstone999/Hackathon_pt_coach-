from Exercise_Standard import EXERCISES

class ExerciseValidator:
    def __init__(self):
        self.standards = EXERCISES
        self.angle_history = []
        self.form_history = []
        self.rep_state = 'waiting'
        self.last_peak_angle = None
        self.active_side = None  # Track which side is being used

    def check_start_position(self, exercise_name, current_angles):
        """
        Check if user is in correct starting position

        Args:
            exercise_name: Exercise being performed
            current_angles: Dictionary of current joint angles

        Returns:
            (is_in_start_position, feedback)
        """
        if exercise_name not in self.standards:
            return False, "Unknown exercise"

        exercise = self.standards[exercise_name]

        # Check if exercise has start position defined
        if "start_position" not in exercise:
            return True, "No start position required"

        start_position = exercise["start_position"]
        in_start_position = True
        feedback_messages = []

        for joint, angle_value in current_angles.items():
            if angle_value is None:
                continue

            if joint in start_position:
                min_angle = start_position[joint]["min"]
                max_angle = start_position[joint]["max"]

                if min_angle <= angle_value <= max_angle:
                    feedback_messages.append(f"{joint.title()}: Ready ✓")
                else:
                    in_start_position = False
                    if angle_value < min_angle:
                        feedback_messages.append(f"{joint.title()}: Move to starting position (too low)")
                    else:
                        feedback_messages.append(f"{joint.title()}: Move to starting position (too high)")

        if in_start_position:
            feedback = "Starting position correct! Begin exercise."
        else:
            feedback = "Get into starting position: " + " | ".join(feedback_messages)

        return in_start_position, feedback

    def check_end_position(self, exercise_name, current_angles):
        """
        Check if user has returned to correct ending position

        Args:
            exercise_name: Exercise being performed
            current_angles: Dictionary of current joint angles

        Returns:
            (is_in_end_position, feedback)
        """
        if exercise_name not in self.standards:
            return False, "Unknown exercise"

        exercise = self.standards[exercise_name]

        # Check if exercise has end position defined
        if "end_position" not in exercise:
            return True, "No end position required"

        end_position = exercise["end_position"]
        in_end_position = True
        feedback_messages = []

        for joint, angle_value in current_angles.items():
            if angle_value is None:
                continue

            if joint in end_position:
                min_angle = end_position[joint]["min"]
                max_angle = end_position[joint]["max"]

                if min_angle <= angle_value <= max_angle:
                    feedback_messages.append(f"{joint.title()}: Complete ✓")
                else:
                    in_end_position = False
                    feedback_messages.append(f"{joint.title()}: Return to starting position")

        if in_end_position:
            feedback = "Position complete! " + " | ".join(feedback_messages)
        else:
            feedback = "Complete the movement: " + " | ".join(feedback_messages)

        return in_end_position, feedback

    def check_form(self, exercise_name, current_angles):
        """
        Validate exercise form against standards
        Returns: (is_correct, feedback, status)
        """
        if exercise_name not in self.standards:
            return False, "Unknown exercise", "incorrect"

        exercise = self.standards[exercise_name]
        ideal_angles = exercise["ideal_angles"]

        feedback_messages = []
        all_correct = True

        for joint, angle_value in current_angles.items():
            if angle_value is None:
                continue

            if joint in ideal_angles:
                min_angle = ideal_angles[joint]["min"]
                max_angle = ideal_angles[joint]["max"]
                ideal = ideal_angles[joint]["ideal"]

                if min_angle <= angle_value <= max_angle:
                    feedback_messages.append(f"{joint.title()}: {angle_value:.0f}° ✓")
                else:
                    all_correct = False
                    if angle_value < min_angle:
                        feedback_messages.append(f"{joint.title()}: {angle_value:.0f}° (too low)")
                    else:
                        feedback_messages.append(f"{joint.title()}: {angle_value:.0f}° (too high)")

        if all_correct:
            status = "correct"
            feedback = "Good form! " + " | ".join(feedback_messages)
        else:
            status = "incorrect"
            feedback = "Adjust form: " + " | ".join(feedback_messages)

        return all_correct, feedback, status

    def count_rep(self, exercise_name, current_angles, is_correct):
        """
        Count repetitions with correct form validation
        Uses 3-state machine: waiting -> extending -> returning
        Only counts reps with >= 70% correct form

        Args:
            exercise_name: Exercise being performed
            current_angles: Dictionary of current joint angles
            is_correct: Whether current form is correct

        Returns:
            rep_count (1 if rep completed, 0 otherwise)
        """
        if exercise_name not in self.standards:
            return 0

        exercise = self.standards[exercise_name]

        # Get primary joint for this exercise
        primary_joint = list(exercise["ideal_angles"].keys())[0]
        if primary_joint not in current_angles or current_angles[primary_joint] is None:
            return 0

        angle_value = current_angles[primary_joint]

        # Track angle and form history
        self.angle_history.append(angle_value)
        self.form_history.append(is_correct)

        # Keep history manageable
        if len(self.angle_history) > 15:
            self.angle_history.pop(0)
            self.form_history.pop(0)

        # Need minimum history
        if len(self.angle_history) < 8:
            return 0

        # Get ideal range for peak detection
        ideal_range = exercise["ideal_angles"][primary_joint]
        mid_angle = ideal_range["ideal"]

        current_angle = self.angle_history[-1]
        prev_angle = self.angle_history[-2] if len(self.angle_history) >= 2 else current_angle

        # 3-STATE MACHINE
        if self.rep_state == 'waiting':
            # Start tracking when angle crosses midpoint with correct form
            if current_angle >= mid_angle and is_correct:
                self.rep_state = 'extending'
                self.last_peak_angle = current_angle
            return 0

        elif self.rep_state == 'extending':
            # Track upward movement (angle increasing)
            if current_angle > self.last_peak_angle:
                self.last_peak_angle = current_angle
            elif current_angle < mid_angle:
                # Started coming down, switch to returning
                self.rep_state = 'returning'
            return 0

        elif self.rep_state == 'returning':
            # Track downward movement until crossing midpoint again
            if current_angle < mid_angle:
                # Completed a full cycle - check form quality
                recent_form = self.form_history[-8:]
                correct_form_ratio = sum(recent_form) / len(recent_form) if recent_form else 0

                if correct_form_ratio >= 0.7:  # 70% correct form
                    # COUNT THE REP!
                    self.rep_state = 'waiting'
                    self.angle_history.clear()
                    self.form_history.clear()
                    self.last_peak_angle = None
                    return 1
                else:
                    # Form too poor, don't count
                    self.rep_state = 'waiting'
                    self.angle_history.clear()
                    self.form_history.clear()
                    self.last_peak_angle = None
            return 0

        return 0

    def reset_counter(self):
        """Reset rep counter and state machine"""
        self.angle_history.clear()
        self.form_history.clear()
        self.rep_state = 'waiting'
        self.last_peak_angle = None
        self.active_side = None

    def get_current_state_feedback(self):
        """
        Get human-readable feedback about current state

        Returns:
            String describing current state
        """
        state_messages = {
            'waiting': 'Ready to begin',
            'extending': 'Performing exercise...',
            'returning': 'Returning to start'
        }
        return state_messages.get(self.rep_state, 'Ready')
