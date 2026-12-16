# GradeWise

GradeWise is a desktop grade and GPA calculator designed for college students. It helps you organize courses, track assignment scores, calculate weighted grades, and estimate your University of California (UC) GPA.

Your grades stay on your device. No account or cloud storage is required.

## Features

- Manage multiple courses and their credit units.
- Set custom letter-grade cutoffs for each course.
- Create grading categories with customizable percentage weights.
- Add, edit, and delete assignments and exams.
- Mark uncompleted assignments as N/A to exclude them from calculations.
- Calculate current grades and estimated final grades.
- Calculate a unit-weighted UC GPA with P/NP courses excluded.
- Save changes automatically and restore your data when you reopen the application.
- Manage or clear local data in Settings.

## Getting Started

Open GradeWise and follow these steps:

1. **Add a course.** Enter its name and number of units.
2. **Set grading cutoffs.** Use the grading scale from your course syllabus.
3. **Add grading categories.** For example, Homework, Quizzes, Midterms, and Final Exam. Their weights must total 100%.
4. **Enter assignment scores.** Provide the points earned and the total possible points. Enable N/A for any assignment that has not been completed or graded.
5. **Calculate your grade.** Select Calculate Grade to view the percentage and corresponding letter grade. Subsequent edits update the result automatically.
6. **View your GPA.** Calculated, letter-graded courses contribute to the estimated UC GPA displayed in the sidebar. Enable P/NP for a course to exclude it.

## How Grades Are Calculated

Each category is calculated using the total earned points divided by the total possible points of its completed assignments.

```
Category Score = Total Earned Points / Total Possible Points × 100
```

Category scores are weighted according to their assigned percentages. Categories with no completed assignments are excluded from the current grade calculation, and the remaining weights are normalized.

```
Current Grade = Σ(Category Score × Category Weight) / Σ(Graded Category Weights)
```

The GPA calculation uses the UC letter-grade scale and weights each eligible course by its credit units. Both P and NP are excluded; an F contributes zero grade points but its units are still included.

```
Estimated GPA = Σ(Grade Points × Course Units) / Σ(Eligible Course Units)
```

GradeWise treats blank active assignment scores as incomplete inputs, not zeroes. Mark such assignments as N/A or enter a valid score.

## Privacy and Data

GradeWise does not require you to provide a name, email address, or account. Course and grade information is saved locally on your device.

- No cloud synchronization.
- No in-app advertising or analytics.
- Local automatic saving, including course settings and grading scales.

On Windows, application data is stored in:

```
%APPDATA%\GradeWise\grades.json
```

To remove your data, open **Settings → Reset All Data** and confirm the deletion. This removes the application's saved grades, courses, assignments, and preferences. It does not remove external backups or copies you have made. Local data is not encrypted, and ordinary file deletion is not a guarantee of secure physical erasure.

## Important Notes

GradeWise is a planning tool, not an official university grade report. Results depend on the accuracy and completeness of the information you enter. Always refer to your instructor's syllabus and official academic records for confirmed grades and GPA.

The application estimates GPA only from the courses you enter. It does not automatically account for historical coursework, repeated-course adjustments, or other university-specific exceptions. Extra-credit scores above the maximum possible points are not currently supported.

## Running from Source (Windows)

If using the complete source project, install Node.js and run the following commands from the project directory:

```powershell
npm.cmd install
npm.cmd run dev
```

## Download

Download the latest Windows installer from the
[Releases page](https://github.com/Aki-929/GradeWise/releases/latest).
