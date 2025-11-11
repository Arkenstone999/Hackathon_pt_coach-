# Physical Therapy Coach

Real-time exercise form analysis using computer vision.

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

## Run

```bash
streamlit run app.py
```

## Features

- **Live webcam pose detection** using MediaPipe
- **Real-time form validation** against medical standards
- **Automatic rep counting**
- **Session logging** with progress tracking
- **Therapist dashboard** with compliance metrics

## Exercises Included

1. Shoulder Lateral Raises (shoulder_abduction)
2. Bodyweight Squats (knee_flexion)
3. Side-Lying Leg Lifts (hip_abduction)

## Usage

1. Select exercise from sidebar
2. Click "Start Session"
3. Perform exercise in front of webcam
4. Get real-time feedback on form
5. Click "End Session" to save progress
6. View reports in "Therapist Reports" page
