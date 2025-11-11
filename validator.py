from Exercise_Standard import EXERCISES

class ExerciseValidator:
    def __init__(self):
        self.standards = EXERCISES
        self.angle_history = []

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

    def count_rep(self, exercise_name, angle_value, joint_name):
        """
        Count repetitions based on ROM cycles
        Returns: rep_count
        """
        if exercise_name not in self.standards:
            return 0

        exercise = self.standards[exercise_name]
        if joint_name not in exercise["ideal_angles"]:
            return 0

        self.angle_history.append(angle_value)

        # Keep only last 10 measurements
        if len(self.angle_history) > 10:
            self.angle_history.pop(0)

        # Simple rep detection: peak-to-valley cycle
        if len(self.angle_history) >= 5:
            mid_idx = len(self.angle_history) // 2
            if self.angle_history[mid_idx] > max(self.angle_history[:mid_idx]) and \
               self.angle_history[mid_idx] > max(self.angle_history[mid_idx+1:]):
                self.angle_history.clear()
                return 1

        return 0

    def reset_counter(self):
        """Reset rep counter"""
        self.angle_history.clear()
