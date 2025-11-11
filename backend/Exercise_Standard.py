# Exercise Database for PT Coach
EXERCISES = {
    "shoulder_abduction": {
        "name": "Shoulder Lateral Raises",
        "description": "Strengthens shoulder muscles and improves range of motion",
        "target_joints": ["shoulder"],
        "ideal_angles": {
            "shoulder": {"min": 70, "max": 90, "ideal": 80}
        },
        # Start position: arms at rest (close to 180°, nearly straight down)
        # End position: same as start (arms must return to rest)
        "start_position": {
            "shoulder": {"min": 160, "max": 180, "ideal": 175}
        },
        "end_position": {
            "shoulder": {"min": 160, "max": 180, "ideal": 175}
        },
        "common_errors": [
            "Shoulder shrugging",
            "Bending elbows too much",
            "Using body momentum",
            "Raising above shoulder height",
            "Not starting from rest position",
            "Not returning to starting position"
        ],
        "instructions": [
            "Stand with feet shoulder-width apart",
            "Start with arms relaxed at your sides",
            "Keep elbows slightly bent",
            "Raise arms sideways to shoulder height",
            "Lower with control back to starting position",
            "Keep shoulders relaxed"
        ],
        "target_muscles": ["Deltoids", "Supraspinatus"],
        "difficulty": "Beginner"
    },
    
    "knee_flexion": {
        "name": "Bodyweight Squats",
        "description": "Strengthens legs and improves knee stability",
        "target_joints": ["knee", "hip"],
        "ideal_angles": {
            "knee": {"min": 40, "max": 70, "ideal": 55},
            "hip": {"min": 30, "max": 50, "ideal": 40}
        },
        # Start position: standing straight (knee ~170°, hip ~170°)
        # End position: same as start (must return to standing)
        "start_position": {
            "knee": {"min": 160, "max": 180, "ideal": 175},
            "hip": {"min": 160, "max": 180, "ideal": 175}
        },
        "end_position": {
            "knee": {"min": 160, "max": 180, "ideal": 175},
            "hip": {"min": 160, "max": 180, "ideal": 175}
        },
        "common_errors": [
            "Knees going past toes",
            "Rounding the back",
            "Heels lifting off ground",
            "Knees collapsing inward",
            "Not standing fully upright at start/end",
            "Partial squats without returning to standing"
        ],
        "instructions": [
            "Stand with feet shoulder-width apart",
            "Start from fully upright standing position",
            "Lower as if sitting in a chair",
            "Keep knees behind toes",
            "Push through heels to stand",
            "Return to fully upright position",
            "Keep chest up and back straight"
        ],
        "target_muscles": ["Quadriceps", "Hamstrings", "Glutes"],
        "difficulty": "Beginner"
    },
    
    "hip_abduction": {
        "name": "Side-Lying Leg Lifts",
        "description": "Strengthens hip muscles for stability",
        "target_joints": ["hip"],
        "ideal_angles": {
            "hip": {"min": 25, "max": 45, "ideal": 35}
        },
        # Start position: legs together (hip ~175°, nearly straight)
        # End position: same as start (legs must return together)
        "start_position": {
            "hip": {"min": 165, "max": 180, "ideal": 175}
        },
        "end_position": {
            "hip": {"min": 165, "max": 180, "ideal": 175}
        },
        "common_errors": [
            "Rolling torso backward",
            "Hiking hip upward",
            "Rotating leg instead of lifting",
            "Using momentum",
            "Not starting with legs together",
            "Not returning leg to starting position"
        ],
        "instructions": [
            "Lie on your side with legs straight",
            "Start with legs together in a straight line",
            "Keep body in straight line",
            "Lift top leg toward ceiling",
            "Lower with control back to starting position",
            "Keep hips stacked vertically"
        ],
        "target_muscles": ["Gluteus Medius", "Hip Abductors"],
        "difficulty": "Intermediate"
    }
}

# Sample patient cases for testing
PATIENT_CASES = [
    {
        "condition": "Rotator Cuff Injury",
        "recommended_exercises": ["shoulder_abduction"],
        "goals": ["Improve shoulder strength", "Increase range of motion"],
        "precautions": ["Avoid overhead movements", "No heavy weights"]
    },
    {
        "condition": "Knee Osteoarthritis", 
        "recommended_exercises": ["knee_flexion"],
        "goals": ["Strengthen leg muscles", "Improve knee stability"],
        "precautions": ["Avoid deep squats", "Stop if pain increases"]
    },
    {
        "condition": "Hip Weakness",
        "recommended_exercises": ["hip_abduction"], 
        "goals": ["Strengthen hip muscles", "Improve walking stability"],
        "precautions": ["Maintain proper form", "Avoid hip hiking"]
    }
]