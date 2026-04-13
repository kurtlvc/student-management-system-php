<?php

// BORETA - number 7

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *'); // Allow AJAX from same server

require_once __DIR__ . '/db.php';

$action = $_REQUEST['action'] ?? '';

// Route to the correct handler based on the action parameter
switch ($action) {

    case 'save':
        saveGrade($conn);
        break;

    case 'get':
        getGrade($conn);
        break;

    case 'all':
        getAllGrades($conn);
        break;

    default:
        respond(false, 'Unknown action.');
}


// SAVE GRADE
// Accepts: student_id, course_code, prelim, midterm, finals (via POST)
// Behavior: INSERT if no record exists, UPDATE if one already does.

function saveGrade(mysqli $conn): void {

    // --- 1. Collect inputs ---
    $student_id  = trim($_POST['student_id']  ?? '');
    $course_code = trim($_POST['course_code'] ?? '');
    $prelim      = $_POST['prelim']  ?? '';
    $midterm     = $_POST['midterm'] ?? '';
    $finals      = $_POST['finals']  ?? '';

    // --- 2. Server-side validation ---

    // Required fields
    if (empty($student_id))  respond(false, 'Student ID is required.');
    if (empty($course_code)) respond(false, 'Course code is required.');

    // All three grade fields must be present
    if ($prelim === '' || $midterm === '' || $finals === '') {
        respond(false, 'All three grade fields (prelim, midterm, finals) are required.');
    }

    // Must be numeric
    if (!is_numeric($prelim) || !is_numeric($midterm) || !is_numeric($finals)) {
        respond(false, 'Grades must be numeric values.');
    }

    // Cast to float for range check
    $prelim  = (float) $prelim;
    $midterm = (float) $midterm;
    $finals  = (float) $finals;

    // Range: 0 to 100
    foreach (['prelim' => $prelim, 'midterm' => $midterm, 'finals' => $finals] as $label => $val) {
        if ($val < 0 || $val > 100) {
            respond(false, "Grade out of range: {$label} must be between 0 and 100.");
        }
    }

    // Verify student exists in the students table
    $chk = $conn->prepare("SELECT student_id FROM students WHERE student_id = ?");
    $chk->bind_param('s', $student_id);
    $chk->execute();
    if (!$chk->get_result()->num_rows) {
        respond(false, 'Student not found.');
    }
    $chk->close();

    // Verify course exists in the courses table
    $chk2 = $conn->prepare("SELECT code FROM courses WHERE code = ?");
    $chk2->bind_param('s', $course_code);
    $chk2->execute();
    if (!$chk2->get_result()->num_rows) {
        respond(false, 'Course not found.');
    }
    $chk2->close();

    // --- 3. INSERT or UPDATE using prepared statements ---

    // Check if a record already exists for this student-course pair
    $exists = $conn->prepare(
        "SELECT id FROM grades WHERE student_id = ? AND course_code = ?"
    );
    $exists->bind_param('ss', $student_id, $course_code);
    $exists->execute();
    $existingRow = $exists->get_result()->fetch_assoc();
    $exists->close();

    if ($existingRow) {
        // UPDATE existing record
        $stmt = $conn->prepare(
            "UPDATE grades SET prelim = ?, midterm = ?, finals = ?, updated_at = NOW()
             WHERE student_id = ? AND course_code = ?"
        );
        $stmt->bind_param('dddss', $prelim, $midterm, $finals, $student_id, $course_code);
    } else {
        // INSERT new record
        $stmt = $conn->prepare(
            "INSERT INTO grades (student_id, course_code, prelim, midterm, finals)
             VALUES (?, ?, ?, ?, ?)"
        );
        $stmt->bind_param('ssddd', $student_id, $course_code, $prelim, $midterm, $finals);
    }

    if ($stmt->execute()) {
        // Return the computed average so the frontend can display it immediately
        $average = round(($prelim + $midterm + $finals) / 3, 2);
        respond(true, 'Grade saved successfully.', ['average' => $average]);
    } else {
        respond(false, 'Failed to save grade: ' . $conn->error);
    }

    $stmt->close();
}


// GET ONE GRADE RECORD
// Accepts: student_id, course_code (via GET or POST)
// Returns: the grade record as JSON, or null fields if none exists yet

function getGrade(mysqli $conn): void {

    $student_id  = trim($_REQUEST['student_id']  ?? '');
    $course_code = trim($_REQUEST['course_code'] ?? '');

    if (empty($student_id) || empty($course_code)) {
        respond(false, 'student_id and course_code are required.');
    }

    $stmt = $conn->prepare(
        "SELECT prelim, midterm, finals, updated_at
         FROM grades
         WHERE student_id = ? AND course_code = ?"
    );
    $stmt->bind_param('ss', $student_id, $course_code);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if ($row) {
        $avg = round(
            ((float)$row['prelim'] + (float)$row['midterm'] + (float)$row['finals']) / 3,
            2
        );
        respond(true, 'Record found.', ['record' => $row, 'average' => $avg]);
    } else {
        // No record yet — return nulls so the frontend can show blank inputs
        respond(true, 'No record yet.', [
            'record'  => ['prelim' => null, 'midterm' => null, 'finals' => null],
            'average' => null
        ]);
    }
}


// GET ALL GRADES FOR A STUDENT
// Accepts: student_id (via GET or POST)
// Returns: array of all grade records for that student (used by reports)

function getAllGrades(mysqli $conn): void {

    $student_id = trim($_REQUEST['student_id'] ?? '');

    if (empty($student_id)) {
        respond(false, 'student_id is required.');
    }

    $stmt = $conn->prepare(
        "SELECT course_code, prelim, midterm, finals, updated_at
         FROM grades
         WHERE student_id = ?
         ORDER BY course_code"
    );
    $stmt->bind_param('s', $student_id);
    $stmt->execute();
    $rows = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    respond(true, 'Records fetched.', ['records' => $rows]);
}