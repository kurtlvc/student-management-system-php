<?php

// BORETA - number 7

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/db.php';

$action = $_REQUEST['action'] ?? '';

switch ($action) {

    case 'add':
        addAttendance($conn);
        break;

    case 'get':
        getAttendance($conn);
        break;

    case 'delete':
        deleteAttendance($conn);
        break;

    case 'summary':
        getAttendanceSummary($conn);
        break;

    default:
        respond(false, 'Unknown action.');
}



// ADD ATTENDANCE
// Accepts: student_id, course_code, date, status, remarks (via POST)
// Behavior: INSERT new entry; if same date exists, UPDATE (overwrite) it.

function addAttendance(mysqli $conn): void {

    // --- 1. Collect inputs ---
    $student_id  = trim($_POST['student_id']  ?? '');
    $course_code = trim($_POST['course_code'] ?? '');
    $date        = trim($_POST['date']        ?? '');
    $status      = trim($_POST['status']      ?? '');
    $remarks     = trim($_POST['remarks']     ?? '');

    // --- 2. Server-side validation ---

    if (empty($student_id))  respond(false, 'Student ID is required.');
    if (empty($course_code)) respond(false, 'Course code is required.');

    // Date must be present and in YYYY-MM-DD format
    if (empty($date)) {
        respond(false, 'Date is required.');
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !strtotime($date)) {
        respond(false, 'Invalid date format. Use YYYY-MM-DD.');
    }
    // Date must not be in the future
    if ($date > date('Y-m-d')) {
        respond(false, 'Attendance date cannot be in the future.');
    }

    // Status must be one of the allowed ENUM values
    $allowed_statuses = ['present', 'absent', 'late', 'excused'];
    if (!in_array($status, $allowed_statuses, true)) {
        respond(false, 'Invalid status. Allowed: present, absent, late, excused.');
    }

    // Remarks max length check
    if (strlen($remarks) > 255) {
        respond(false, 'Remarks must not exceed 255 characters.');
    }

    // Verify student and course exist
    $chk = $conn->prepare("SELECT student_id FROM students WHERE student_id = ?");
    $chk->bind_param('s', $student_id);
    $chk->execute();
    if (!$chk->get_result()->num_rows) respond(false, 'Student not found.');
    $chk->close();

    $chk2 = $conn->prepare("SELECT code FROM courses WHERE code = ?");
    $chk2->bind_param('s', $course_code);
    $chk2->execute();
    if (!$chk2->get_result()->num_rows) respond(false, 'Course not found.');
    $chk2->close();

    // --- 3. INSERT or UPDATE on duplicate date ---
    // Uses ON DUPLICATE KEY UPDATE because of the UNIQUE KEY (student_id, course_code, date)
    $stmt = $conn->prepare(
        "INSERT INTO attendance (student_id, course_code, date, status, remarks)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), remarks = VALUES(remarks), logged_at = NOW()"
    );
    $stmt->bind_param('sssss', $student_id, $course_code, $date, $status, $remarks);

    if ($stmt->execute()) {
        // Fetch the updated list so the frontend can re-render the attendance table
        getAttendanceForStudent($conn, $student_id, $course_code);
    } else {
        respond(false, 'Failed to log attendance: ' . $conn->error);
    }

    $stmt->close();
}


// GET ATTENDANCE
// Accepts: student_id, course_code (via GET or POST)
// Returns: all attendance entries sorted newest-first

function getAttendance(mysqli $conn): void {
    $student_id  = trim($_REQUEST['student_id']  ?? '');
    $course_code = trim($_REQUEST['course_code'] ?? '');

    if (empty($student_id) || empty($course_code)) {
        respond(false, 'student_id and course_code are required.');
    }

    getAttendanceForStudent($conn, $student_id, $course_code);
}

// Internal helper — fetch attendance and build summary, then respond
function getAttendanceForStudent(mysqli $conn, string $student_id, string $course_code): void {
    $stmt = $conn->prepare(
        "SELECT id, date, status, remarks
         FROM attendance
         WHERE student_id = ? AND course_code = ?
         ORDER BY date DESC"
    );
    $stmt->bind_param('ss', $student_id, $course_code);
    $stmt->execute();
    $entries = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    // Build summary counts for the frontend badge display
    $total   = count($entries);
    $present = count(array_filter($entries, fn($e) => $e['status'] === 'present'));
    $late    = count(array_filter($entries, fn($e) => $e['status'] === 'late'));
    $absent  = count(array_filter($entries, fn($e) => $e['status'] === 'absent'));
    $excused = count(array_filter($entries, fn($e) => $e['status'] === 'excused'));
    $pct     = $total > 0 ? round((($present + $late) / $total) * 100) : 0;

    respond(true, 'Attendance fetched.', [
        'entries' => $entries,
        'summary' => [
            'total'   => $total,
            'present' => $present,
            'late'    => $late,
            'absent'  => $absent,
            'excused' => $excused,
            'pct'     => $pct
        ]
    ]);
}



// DELETE ATTENDANCE
// Accepts: id (the attendance row's primary key) via POST
// Returns: updated attendance list and summary
function deleteAttendance(mysqli $conn): void {

    $id          = (int) ($_POST['id']          ?? 0);
    $student_id  = trim($_POST['student_id']    ?? '');
    $course_code = trim($_POST['course_code']   ?? '');

    if ($id <= 0)            respond(false, 'Invalid attendance ID.');
    if (empty($student_id))  respond(false, 'Student ID is required.');
    if (empty($course_code)) respond(false, 'Course code is required.');

    // Confirm the row belongs to the given student-course pair (security check)
    $check = $conn->prepare(
        "SELECT id FROM attendance WHERE id = ? AND student_id = ? AND course_code = ?"
    );
    $check->bind_param('iss', $id, $student_id, $course_code);
    $check->execute();
    if (!$check->get_result()->num_rows) {
        respond(false, 'Attendance record not found.');
    }
    $check->close();

    $stmt = $conn->prepare("DELETE FROM attendance WHERE id = ?");
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        // Return the refreshed list so the frontend re-renders without a page reload
        getAttendanceForStudent($conn, $student_id, $course_code);
    } else {
        respond(false, 'Failed to delete attendance: ' . $conn->error);
    }

    $stmt->close();
}


// ATTENDANCE SUMMARY FOR A STUDENT (all courses combined)
// Used by: Reports page and Dashboard average calculations
function getAttendanceSummary(mysqli $conn): void {

    $student_id = trim($_REQUEST['student_id'] ?? '');
    if (empty($student_id)) respond(false, 'student_id is required.');

    $stmt = $conn->prepare(
        "SELECT status FROM attendance WHERE student_id = ?"
    );
    $stmt->bind_param('s', $student_id);
    $stmt->execute();
    $rows = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    $total   = count($rows);
    $present = count(array_filter($rows, fn($r) => $r['status'] === 'present'));
    $late    = count(array_filter($rows, fn($r) => $r['status'] === 'late'));
    $pct     = $total > 0 ? round((($present + $late) / $total) * 100) : null;

    respond(true, 'Summary fetched.', [
        'total'   => $total,
        'present' => $present,
        'late'    => $late,
        'pct'     => $pct
    ]);
}