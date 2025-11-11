# Simple Therapist Dashboard Guide

## Overview

The new dashboard shows **3 simple metrics** that answer the most important questions:

1. **Is the patient doing exercises correctly?** → Exercise Quality
2. **Are they getting better?** → Progress Trend
3. **Are they showing up?** → This Week compliance

---

## The Big 3 Metrics

### 1. Exercise Quality ✓

**Shows:** How well the patient is doing exercises

**Simple Rating:**
- ✅ **Excellent** (80-100%) - Most reps have good form
- ✅ **Good** (60-80%) - Decent but room for improvement
- ⚠️ **Needs Work** (40-60%) - Many reps with poor form
- ❌ **Poor** (<40%) - Most reps are incorrect

**What it means:**
- Higher = Patient is following instructions correctly
- Lower = Patient may need form coaching or exercises are too hard

---

### 2. Progress Trend 📈

**Shows:** Is the patient improving over time?

**Simple Status:**
- 📈 **Improving** - ROM (range of motion) is increasing
- ➡️ **Stable** - ROM is staying the same
- 📉 **Declining** - ROM is decreasing (possible problem!)

**What it means:**
- Improving = Treatment is working!
- Stable = Maintaining current level (may be ready to progress)
- Declining = Red flag - check for pain or re-injury

**How it's calculated:**
Compares first half of sessions vs recent sessions

---

### 3. This Week 📅

**Shows:** Did the patient do their exercises this week?

**Simple Status:**
- ✅ **On Track** - 3+ sessions this week (goal achieved!)
- ⚠️ **Partial** - 1-2 sessions (needs reminder)
- ❌ **Missing** - 0 sessions (check in with patient)

**What it means:**
- Compliance is critical for recovery
- Missing sessions = slower progress

---

## Red Flags Section ⚠️

**Automatically detects problems:**

1. **Sudden Performance Drop**
   - Example: "85° → 72°" in one session
   - **Why it matters:** Could indicate pain or re-injury

2. **Low Form Quality**
   - Example: "Form quality is low (45%)"
   - **Why it matters:** Patient may be rushing or exercises are too hard

3. **Missed Sessions**
   - Example: "No sessions completed this week"
   - **Why it matters:** Non-compliance delays recovery

**Action:** These require therapist follow-up

---

## Progress Chart

**Simple line graph showing:**
- X-axis: Session number (#1, #2, #3...)
- Y-axis: Average ROM (degrees)
- Line going **up** = Good!
- Line going **down** = Investigate!

**Tip:** Higher is better (more range of motion)

---

## Recent Sessions Table

**Quick view of last 5 sessions:**

| Date | Exercise | Reps | Quality | Duration |
|------|----------|------|---------|----------|
| Today | Shoulder Raises | 8/10 | ✅ 80% | 5m |
| Yesterday | Squats | 10/10 | ✅ 100% | 7m |

**What each column means:**
- **Reps:** Valid reps / Total reps (e.g., "8/10" = 8 good reps out of 10 total)
- **Quality:**
  - ✅ = 80%+ correct form (excellent)
  - ⚠️ = 60-80% (acceptable)
  - ❌ = <60% (needs work)
- **Duration:** How long the session took

---

## What's Different from Before?

### Before (Old Dashboard):
- ❌ Just showed averages
- ❌ Hard to see quality vs quantity
- ❌ No clear indication of problems
- ❌ Lots of numbers, hard to interpret

### After (New Dashboard):
- ✅ Clear quality scoring (Excellent/Good/Poor)
- ✅ Simple trend indicators (📈/➡️/📉)
- ✅ Automatic problem detection
- ✅ Easy to understand at a glance

---

## How to Use This Dashboard

### Quick Daily Check (30 seconds):
1. Look at "This Week" - Are they showing up? ✅ or ❌
2. Check for Red Flags - Any warnings? ⚠️
3. Done!

### Weekly Review (2 minutes):
1. Check all 3 big metrics
2. Look at Progress Chart - Is it going up?
3. Review Recent Sessions table
4. Address any red flags with patient

### Monthly Assessment (5 minutes):
1. Compare this month vs last month using chart
2. Evaluate if patient is ready to progress exercises
3. Adjust prescription if needed

---

## Real Example

```
┌─────────────────────────────────────┐
│ Exercise Quality                     │
│ Excellent                            │
│ 87% of reps with good form          │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Progress Trend                       │
│ 📈 Improving                        │
│ Comparing recent vs past sessions   │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ This Week                            │
│ On Track                             │
│ 3 sessions completed                │
└─────────────────────────────────────┘

⚠️ Things to Watch
• No red flags - great work!
```

**Interpretation:**
- Patient is doing well!
- Exercises are correct, they're improving, and they're showing up consistently
- No action needed, continue current plan

---

## Common Scenarios

### Scenario 1: Declining Progress
```
Progress Trend: 📉 Declining
Red Flag: Sudden drop 88° → 75°
```
**Action:** Call patient - check for pain or re-injury

### Scenario 2: Poor Quality
```
Exercise Quality: Needs Work (55%)
Red Flag: Form quality is low
```
**Action:** Schedule form review session, may need easier exercises

### Scenario 3: Low Compliance
```
This Week: Missing
Red Flag: No sessions this week
```
**Action:** Send reminder, check for barriers to exercise

### Scenario 4: All Good!
```
Quality: Excellent
Progress: Improving
This Week: On Track
```
**Action:** Keep it up! Consider progressing exercises if sustained

---

## Technical Details (Optional)

### Quality Score Calculation:
```
Quality = (Valid Reps / Total Reps) × 100

Valid Rep = Rep that:
- Started from correct position
- Reached target ROM with good form
- Returned to ending position
- Maintained 70%+ correct form throughout
```

### Progress Trend Calculation:
```
1. Split all sessions into 2 groups (old vs new)
2. Calculate average ROM for each group
3. Compare:
   - Improvement > 2° → "Improving"
   - Change < 2° → "Stable"
   - Decline > 2° → "Declining"
```

### Data Tracked Per Session:
- Total reps
- Valid reps (full, correct execution)
- Best angle achieved
- Worst angle achieved
- Form percentage (% of time in correct form)
- Active side (left or right)

---

## FAQ

**Q: What's a "valid rep"?**
A: A rep done properly from start to finish with good form

**Q: Why do I see "8/10 reps"?**
A: Patient did 10 reps total, but only 8 were done correctly

**Q: When should I be concerned?**
A: When you see red flags or "Declining" trend

**Q: How often should I check the dashboard?**
A: Daily quick check (30s), weekly review (2min)

**Q: Can patients see this dashboard?**
A: No, this is therapist-only analytics

**Q: What if there's no data?**
A: Dashboard will show "No Data" - wait for patient to complete sessions

---

## Summary

The new dashboard makes it **simple** to answer:

1. ✅ **Quality?** → Excellent/Good/Needs Work
2. 📈 **Progress?** → Improving/Stable/Declining
3. 📅 **Compliance?** → On Track/Partial/Missing

No complex math, no confusing averages - just clear, actionable insights!
