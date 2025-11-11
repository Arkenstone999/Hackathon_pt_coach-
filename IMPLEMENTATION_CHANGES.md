# Implementation Changes - PT Coach Bilateral Detection & Start-to-End Validation

## Overview

This document describes the major improvements implemented in the PT Coach system to address two critical requirements:

1. **Bilateral Detection**: Detect and track exercises on both left and right sides
2. **Start-to-End Validation**: Ensure exercises are performed correctly from starting position through completion

## Changes Summary

### Modified Files

1. `backend/Exercise_Standard.py` - Added start/end position definitions
2. `backend/pose_detector.py` - Implemented bilateral angle detection
3. `backend/validator.py` - Added start-to-end validation state machine
4. `backend/main.py` - Updated WebSocket handler to use new features
5. `app.py` - Updated Streamlit app with bilateral detection

---

## Detailed Changes

### 1. Exercise_Standard.py

**What Changed:**
Added `start_position` and `end_position` definitions for all exercises.

**Why:**
To enforce proper exercise technique by requiring users to:
- Start from the correct resting position
- Complete the full range of motion
- Return to the ending position

**Example:**
```python
"shoulder_abduction": {
    "ideal_angles": {
        "shoulder": {"min": 70, "max": 90, "ideal": 80}  # Target position
    },
    "start_position": {
        "shoulder": {"min": 160, "max": 180, "ideal": 175}  # Arms at rest
    },
    "end_position": {
        "shoulder": {"min": 160, "max": 180, "ideal": 175}  # Must return to rest
    }
}
```

**Impact:**
- Shoulder raises: Must start with arms down (160-180°) and return to starting position
- Squats: Must start standing upright (160-180° knee/hip) and return to standing
- Leg lifts: Must start with legs together (165-180° hip) and return together

---

### 2. pose_detector.py

**What Changed:**
Added three new methods for bilateral detection:

#### `get_joint_angle(landmarks, joint_name, side='right')`
- Modified to accept a `side` parameter ('left' or 'right')
- Uses appropriate landmark indices for each side:
  - **Left side**: 11 (shoulder), 13 (elbow), 15 (wrist), 23 (hip), 25 (knee), 27 (ankle)
  - **Right side**: 12 (shoulder), 14 (elbow), 16 (wrist), 24 (hip), 26 (knee), 28 (ankle)

#### `get_bilateral_angles(landmarks, joint_name)`
- Calculates angles for BOTH left and right sides simultaneously
- Returns dictionary with:
  - `left`: Left side angle
  - `right`: Right side angle
  - `active_side`: Which side has better visibility
  - `left_visibility`: Visibility score (0-1)
  - `right_visibility`: Visibility score (0-1)

#### `get_side_visibility(landmarks, joint_name)`
- Calculates average MediaPipe visibility score for each side
- Used to determine which side to track (the one with better visibility)

**Why:**
- Allows users to perform exercises with either left or right side
- Automatically selects the side with better camera visibility
- More flexible and user-friendly

**Example Output:**
```python
{
    'left': 85.5,           # Left shoulder angle
    'right': 175.2,         # Right shoulder angle
    'active_side': 'left',  # Left side is more visible/active
    'left_visibility': 0.92,
    'right_visibility': 0.65
}
```

---

### 3. validator.py

**What Changed:**
Complete overhaul of the validation and rep counting logic.

#### New Methods:

**`check_start_position(exercise_name, current_angles)`**
- Validates if user is in correct starting position
- Returns: `(is_in_start_position, feedback)`
- Example feedback: "Starting position correct! Begin exercise."

**`check_end_position(exercise_name, current_angles)`**
- Validates if user has returned to ending position
- Returns: `(is_in_end_position, feedback)`
- Example feedback: "Complete the movement: Return to starting position"

**`get_current_state_feedback()`**
- Provides human-readable feedback about current state
- Returns messages like "Get into starting position", "Performing exercise...", etc.

#### Modified State Machine:

**Old States:**
- `waiting` → `extending` → `returning` → `waiting`

**New States:**
1. **`waiting_for_start`**: Waiting for user to get into starting position
2. **`in_start_position`**: User is in correct start position, ready to begin
3. **`executing`**: User is performing the exercise (moving toward target)
4. **`at_peak`**: User reached target position with correct form
5. **`returning`**: User is returning to ending position
6. Back to **`in_start_position`** when rep completes successfully

#### Modified `count_rep()` Method:

**Old Signature:**
```python
count_rep(exercise_name, angle_value, joint_name, is_correct)
```

**New Signature:**
```python
count_rep(exercise_name, current_angles, is_correct)
```

**Key Changes:**
- Receives full `current_angles` dictionary instead of single angle
- Enforces start position before allowing movement
- Tracks full movement cycle: start → peak → end
- Only counts rep if:
  - Started from correct position
  - Reached target with correct form
  - Returned to ending position
  - Maintained ≥70% correct form throughout

**Example Flow:**
```
User starts:         waiting_for_start
Arms down (175°):    → in_start_position (✓)
Begin raising:       → executing
Reach 80° correctly: → at_peak (✓)
Lowering arm:        → returning
Back to 175°:        → in_start_position (REP COUNTED! ✓)
```

---

### 4. main.py (FastAPI Backend)

**What Changed:**
Updated WebSocket endpoint to use bilateral detection and new validation.

**Key Modifications:**

```python
# OLD CODE:
for joint in ["shoulder", "knee", "hip"]:
    angle = detector.get_joint_angle(results.pose_landmarks.landmark, joint)
    current_angles[joint] = angle

rep_detected = validator.count_rep(
    exercise_name,
    current_angles[primary_joint],  # Single angle
    primary_joint,
    is_correct
)
```

```python
# NEW CODE:
bilateral_data = {}
current_angles = {}
active_side = None

for joint in ["shoulder", "knee", "hip"]:
    bilateral_angles = detector.get_bilateral_angles(
        results.pose_landmarks.landmark,
        joint
    )
    bilateral_data[joint] = bilateral_angles

    # Use angle from active side (better visibility)
    active_side = bilateral_angles['active_side']
    if active_side:
        current_angles[joint] = bilateral_angles[active_side]

# Check start/end positions
in_start_position, start_feedback = validator.check_start_position(...)
in_end_position, end_feedback = validator.check_end_position(...)

# Count reps with full angles dictionary
rep_detected = validator.count_rep(
    exercise_name,
    current_angles,  # Full dictionary
    is_correct
)
```

**New Response Fields:**
```python
response = {
    "bilateral_data": {...},      # Both sides' angles
    "active_side": "left",        # Which side is being tracked
    "rep_state": "executing",     # Current state
    "in_start_position": False,   # Start position status
    "in_end_position": False,     # End position status
    # ... existing fields
}
```

---

### 5. app.py (Streamlit App)

**What Changed:**
Updated to match backend implementation with bilateral detection.

**Key Features:**
- Shows active side in video overlay: `"Side: LEFT"`
- Displays state feedback: `"Ready! Begin your exercise"`
- Shows angles for both sides: `"Shoulder: 85° (L: 85° / R: 175°)"`
- Uses same validation logic as backend

---

## How It Works Now

### User Experience Flow

#### 1. Starting an Exercise

**Before (Old System):**
- User could start from any position
- Reps counted based on peak detection
- No guarantee of proper form from start to finish

**After (New System):**
```
1. User clicks "Start Session"
2. System detects pose on both left and right sides
3. Feedback: "[Get into starting position] Move to starting position"
4. User gets into starting position (e.g., arms down for shoulder raises)
5. Feedback changes: "[Ready! Begin your exercise] Starting position correct!"
```

#### 2. Performing a Repetition

**State Progression:**
```
State: waiting_for_start
  → User gets arms down to 175°
  → Feedback: "Shoulder: Ready ✓"

State: in_start_position
  → User begins raising arm
  → Feedback: "[Performing exercise...] Good form!"

State: executing
  → User reaches 80° with correct form
  → Feedback: "[Performing exercise...] Shoulder: 80° ✓"

State: at_peak
  → User holds position, then lowers
  → Feedback: "[Good! Now return to start] Lower with control"

State: returning
  → User lowers arm back to 175°
  → Feedback: "[Returning...] Complete the movement"

State: in_start_position
  → REP COUNTED! Counter: 1 rep
  → Ready for next rep immediately
```

#### 3. Bilateral Detection in Action

**Scenario 1: User turns to show left side**
```
Frame 1: Right side visible
- bilateral_data: {left: 85°, right: 175°, active_side: 'right'}
- Tracking: Right shoulder

Frame 50: User rotates, left side more visible
- bilateral_data: {left: 85°, right: 170°, active_side: 'left'}
- Tracking: SWITCHES to left shoulder
- System seamlessly continues tracking the exercise
```

**Scenario 2: User performs with non-dominant side**
```
User prefers left arm due to injury:
- Left arm raised: 80° (correct form)
- Right arm down: 175° (at rest)
- active_side: 'left' (better movement/visibility)
- System tracks left side, counts reps correctly
```

---

## Technical Details

### MediaPipe Landmark Indices

**Upper Body:**
- Left shoulder: 11
- Right shoulder: 12
- Left elbow: 13
- Right elbow: 14
- Left wrist: 15
- Right wrist: 16

**Lower Body:**
- Left hip: 23
- Right hip: 24
- Left knee: 25
- Right knee: 26
- Left ankle: 27
- Right ankle: 28

### Visibility Scoring

MediaPipe provides a `visibility` score (0-1) for each landmark:
- `1.0`: Fully visible
- `0.5`: Partially visible/occluded
- `0.0`: Not visible

**How we use it:**
```python
# Calculate average visibility for each side
left_vis = (landmarks[11].visibility + landmarks[13].visibility + landmarks[23].visibility) / 3
right_vis = (landmarks[12].visibility + landmarks[14].visibility + landmarks[24].visibility) / 3

# Select side with better visibility
active_side = 'left' if left_vis > right_vis else 'right'
```

### State Machine Logic

**Rep Validation Requirements:**

1. **Start Position** (waiting_for_start → in_start_position)
   - All joints in start_position range
   - Example: shoulder 160-180° for arm raises

2. **Movement Initiation** (in_start_position → executing)
   - Angle moves 5° away from start position
   - Prevents false starts from fidgeting

3. **Target Achievement** (executing → at_peak)
   - Angle enters ideal_angles range (70-90° for shoulder)
   - Form must be correct (is_correct = True)

4. **Return Movement** (at_peak → returning)
   - Angle moves above max target (90°)
   - Heading back toward start

5. **Completion** (returning → in_start_position)
   - Angle back in end_position range (160-180°)
   - ≥70% of recent frames had correct form
   - **REP COUNTED!**

6. **Invalid Movement Handling**
   - If form lost during execution → Reset to waiting_for_start
   - If user moves incorrectly from start → Reset to waiting_for_start
   - Must start over from proper starting position

---

## Benefits

### For Users:

1. **Flexibility**: Can use left or right side, system auto-detects
2. **Proper Technique**: Enforces full range of motion from start to finish
3. **Clear Guidance**: Real-time state feedback guides through exercise
4. **Injury-Friendly**: Can use non-injured side without manual selection

### For Therapists:

1. **Quality Assurance**: Reps only counted when properly executed
2. **Better Data**: Know that logged reps represent correct form throughout
3. **Progress Tracking**: More accurate ROM measurements
4. **Compliance**: Can verify patients are doing full exercises, not partial reps

### For System:

1. **Robustness**: Works regardless of camera angle or user position
2. **Accuracy**: Tracks whichever side is better visible
3. **Validation**: Multiple checkpoints ensure quality over quantity
4. **Extensibility**: Easy to add new exercises with start/end positions

---

## Testing Recommendations

### Test Case 1: Normal Execution
1. Start session with shoulder abduction
2. Stand with arms at sides (175°)
3. Verify feedback: "Get into starting position" then "Ready! Begin"
4. Raise arm to 80° with good form
5. Lower arm back to 175°
6. Verify rep counted

### Test Case 2: Bilateral Switching
1. Start facing camera showing right side
2. Perform partial rep
3. Rotate to show left side
4. Complete rep with left side
5. Verify system tracks left side, counts rep

### Test Case 3: Invalid Start
1. Start with arm already raised (100°)
2. Perform lowering motion
3. Verify NO rep counted
4. Verify feedback: "Get into starting position"
5. Lower to 175°, then perform proper rep
6. Verify rep counted

### Test Case 4: Lost Form
1. Start correctly (175°)
2. Begin raising arm
3. Lose form at 50° (bad posture)
4. Continue to 80°
5. Return to 175°
6. Verify NO rep counted (form lost during execution)

### Test Case 5: Partial Reps
1. Start correctly (175°)
2. Raise to only 60° (below minimum 70°)
3. Return to 175°
4. Verify NO rep counted
5. Perform full rep to 80°
6. Verify rep counted

---

## API Response Changes

### Before:
```json
{
  "angles": {
    "shoulder": 85,
    "knee": 175,
    "hip": 170
  },
  "is_correct": true,
  "feedback": "Good form! Shoulder: 85° ✓",
  "rep_detected": 0
}
```

### After:
```json
{
  "angles": {
    "shoulder": 85,
    "knee": 175,
    "hip": 170
  },
  "bilateral_data": {
    "shoulder": {
      "left": 85,
      "right": 175,
      "active_side": "left",
      "left_visibility": 0.92,
      "right_visibility": 0.65
    }
  },
  "active_side": "left",
  "is_correct": true,
  "feedback": "[Performing exercise...] Good form! Shoulder: 85° ✓",
  "rep_state": "executing",
  "in_start_position": false,
  "in_end_position": false,
  "rep_detected": 0
}
```

---

## Future Enhancements

### Potential Improvements:

1. **Sticky Side Selection**: Once user starts with one side, lock to that side for the entire session
2. **Side-Specific Analytics**: Track left vs right performance separately
3. **Asymmetry Detection**: Alert if one side significantly weaker than other
4. **Custom Start Positions**: Allow therapists to define patient-specific start positions
5. **Progressive Loading**: Gradually increase ROM requirements as patient improves
6. **Multi-Joint Coordination**: Validate that multiple joints move together properly
7. **Speed Control**: Enforce minimum time per rep to prevent rushing

---

## Troubleshooting

### Issue: Reps not counting

**Possible Causes:**
1. Not starting from correct position
   - **Solution**: Ensure starting position matches exercise requirements
2. Not reaching target position
   - **Solution**: Verify reaching ideal_angles range with correct form
3. Not returning to ending position
   - **Solution**: Complete full movement back to start
4. Form lost during exercise
   - **Solution**: Maintain correct form throughout entire rep

### Issue: Wrong side being tracked

**Possible Causes:**
1. Lighting favors one side
   - **Solution**: Adjust lighting or camera position
2. Partial occlusion
   - **Solution**: Move to position where target side is fully visible
3. Movement too subtle on intended side
   - **Solution**: Perform more pronounced movement

### Issue: State stuck in "waiting_for_start"

**Possible Causes:**
1. Current angle not in start_position range
   - **Solution**: Check current angle, adjust position to match start requirements
2. Multiple joints required, one not in position
   - **Solution**: Ensure ALL target joints in starting position (e.g., for squats, both knee AND hip)

---

## Conclusion

These changes transform the PT Coach system from a simple rep counter into a comprehensive form validator that:

✅ Detects both left and right sides automatically
✅ Enforces proper starting position
✅ Validates full range of motion
✅ Ensures proper ending position
✅ Maintains form quality throughout exercise
✅ Provides clear, actionable feedback at each stage

The result is a more robust, user-friendly, and therapeutically effective system that helps patients perform exercises correctly and safely.
