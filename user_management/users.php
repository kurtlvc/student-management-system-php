<?php
// ============================================================
// users.php
// Handles ALL user management actions for Section 3.1.
// Called via jQuery AJAX using $_POST["action"].
//
// Actions:
//   login           — check credentials and return session data
//   register        — create a new student or teacher account
//   get_all         — return all users (for the user list table)
//   add             — admin adds a user directly
//   edit            — update a user's profile info
//   delete          — remove a user from the database
//   check_email     — check if an email is already taken (live validation)
// ============================================================

include $_SERVER['DOCUMENT_ROOT'] . "/scholaris/config/db.php";

// Always return JSON
header("Content-Type: application/json");

$action = $_POST["action"] ?? "";

// ============================================================
// ACTION: login
// Called by login.html when the user clicks "Sign in"
// ============================================================
if ($action == "login") {

    $email    = $_POST["email"];
    $password = $_POST["password"];
    $role     = $_POST["role"];

    // Check if fields are empty
    if (empty($email) || empty($password) || empty($role)) {
        echo json_encode(["success" => false, "message" => "Please fill in all fields."]);
        exit;
    }

    // Look for a matching account in the users table
    $sql    = "SELECT * FROM users WHERE email = '$email' AND password = '$password' AND role = '$role'";
    $result = mysqli_query($conn, $sql);

    if (mysqli_num_rows($result) == 1) {
        $user = mysqli_fetch_assoc($result);
        echo json_encode([
            "success" => true,
            "message" => "Login successful.",
            "data" => [
                "id"    => $user["id"],
                "name"  => $user["name"],
                "email" => $user["email"],
                "role"  => $user["role"],
                "refId" => $user["ref_id"]
            ]
        ]);
    } else {
        echo json_encode(["success" => false, "message" => "Incorrect email, password, or role."]);
    }

// ============================================================
// ACTION: register
// Called by login.html for student or teacher self-registration
// ============================================================
} else if ($action == "register") {

    $type     = $_POST["type"];      // "student" or "teacher"
    $name     = $_POST["name"];
    $email    = $_POST["email"];
    $password = $_POST["password"];

    // Basic checks
    if (empty($name) || empty($email) || empty($password)) {
        echo json_encode(["success" => false, "message" => "Please fill in all fields."]);
        exit;
    }
    if (strlen($password) < 6) {
        echo json_encode(["success" => false, "message" => "Password must be at least 6 characters."]);
        exit;
    }

    // Check if email is already registered
    $check = mysqli_query($conn, "SELECT id FROM users WHERE email = '$email'");
    if (mysqli_num_rows($check) > 0) {
        echo json_encode(["success" => false, "message" => "Email is already registered."]);
        exit;
    }

    // --- Register as Student ---
    if ($type == "student") {

        $studentId = $_POST["studentId"];

        if (empty($studentId)) {
            echo json_encode(["success" => false, "message" => "Student ID is required."]);
            exit;
        }

        // Check if student ID is already taken
        $checkId = mysqli_query($conn, "SELECT id FROM students WHERE student_id = '$studentId'");
        if (mysqli_num_rows($checkId) > 0) {
            echo json_encode(["success" => false, "message" => "Student ID already exists."]);
            exit;
        }

        // Insert into students table
        mysqli_query($conn, "INSERT INTO students (name, email, student_id, section)
                             VALUES ('$name', '$email', '$studentId', '')");

        // Insert login account into users table
        mysqli_query($conn, "INSERT INTO users (name, email, password, role, ref_id)
                             VALUES ('$name', '$email', '$password', 'student', '$studentId')");

        echo json_encode(["success" => true, "message" => "Student account created!"]);

    // --- Register as Teacher ---
    } else if ($type == "teacher") {

        $employeeId = $_POST["employeeId"];
        $department = $_POST["department"] ?? "";

        if (empty($employeeId)) {
            echo json_encode(["success" => false, "message" => "Employee ID is required."]);
            exit;
        }

        // Check if employee ID is already taken
        $checkEmp = mysqli_query($conn, "SELECT id FROM teachers WHERE employee_id = '$employeeId'");
        if (mysqli_num_rows($checkEmp) > 0) {
            echo json_encode(["success" => false, "message" => "Employee ID already exists."]);
            exit;
        }

        // Insert into teachers table
        mysqli_query($conn, "INSERT INTO teachers (name, email, employee_id, department)
                             VALUES ('$name', '$email', '$employeeId', '$department')");

        // Insert login account into users table
        mysqli_query($conn, "INSERT INTO users (name, email, password, role, ref_id)
                             VALUES ('$name', '$email', '$password', 'teacher', '$employeeId')");

        echo json_encode(["success" => true, "message" => "Teacher account created!"]);

    } else {
        echo json_encode(["success" => false, "message" => "Invalid registration type."]);
    }

// ============================================================
// ACTION: check_email
// Called during registration for live email duplicate checking
// ============================================================
} else if ($action == "check_email") {

    $email  = $_POST["email"];
    $result = mysqli_query($conn, "SELECT id FROM users WHERE email = '$email'");

    echo json_encode(["exists" => mysqli_num_rows($result) > 0]);

// ============================================================
// ACTION: get_all
// Called by user.js to load all users into the user list table
// ============================================================
} else if ($action == "get_all") {

    $result = mysqli_query($conn, "SELECT id, name, email, role, ref_id, created_at
                                   FROM users
                                   ORDER BY role, name");
    $users = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $users[] = $row;
    }

    echo json_encode(["success" => true, "data" => $users]);

// ============================================================
// ACTION: add
// Called by user.js when admin fills in the Add User form
// ============================================================
} else if ($action == "add") {

    $name     = $_POST["name"];
    $email    = $_POST["email"];
    $password = $_POST["password"];
    $role     = $_POST["role"];
    $ref_id   = $_POST["ref_id"] ?? "";

    // Validate
    if (empty($name) || empty($email) || empty($password) || empty($role)) {
        echo json_encode(["success" => false, "message" => "All fields are required."]);
        exit;
    }
    if (strlen($password) < 6) {
        echo json_encode(["success" => false, "message" => "Password must be at least 6 characters."]);
        exit;
    }
    if ($role != "admin" && $role != "teacher" && $role != "student") {
        echo json_encode(["success" => false, "message" => "Invalid role."]);
        exit;
    }

    // Check email uniqueness
    $check = mysqli_query($conn, "SELECT id FROM users WHERE email = '$email'");
    if (mysqli_num_rows($check) > 0) {
        echo json_encode(["success" => false, "message" => "Email is already registered."]);
        exit;
    }

    mysqli_query($conn, "INSERT INTO users (name, email, password, role, ref_id)
                         VALUES ('$name', '$email', '$password', '$role', '$ref_id')");

    $newId = mysqli_insert_id($conn);
    echo json_encode(["success" => true, "message" => "User added successfully.", "id" => $newId]);

// ============================================================
// ACTION: edit
// Called by user.js when admin saves changes in the Edit modal
// ============================================================
} else if ($action == "edit") {

    $id       = $_POST["id"];
    $name     = $_POST["name"];
    $email    = $_POST["email"];
    $role     = $_POST["role"];
    $ref_id   = $_POST["ref_id"] ?? "";
    $password = $_POST["password"] ?? "";   // blank = keep the old password

    if (empty($id) || empty($name) || empty($email) || empty($role)) {
        echo json_encode(["success" => false, "message" => "All fields are required."]);
        exit;
    }

    // Check that the email is not already used by a different user
    $check = mysqli_query($conn, "SELECT id FROM users WHERE email = '$email' AND id != '$id'");
    if (mysqli_num_rows($check) > 0) {
        echo json_encode(["success" => false, "message" => "Email is already used by another account."]);
        exit;
    }

    // Build the UPDATE query — only change password if a new one was typed
    if (!empty($password)) {
        if (strlen($password) < 6) {
            echo json_encode(["success" => false, "message" => "Password must be at least 6 characters."]);
            exit;
        }
        $sql = "UPDATE users
                SET name = '$name', email = '$email', role = '$role',
                    ref_id = '$ref_id', password = '$password'
                WHERE id = '$id'";
    } else {
        $sql = "UPDATE users
                SET name = '$name', email = '$email', role = '$role', ref_id = '$ref_id'
                WHERE id = '$id'";
    }

    if (mysqli_query($conn, $sql)) {
        echo json_encode(["success" => true, "message" => "Profile updated successfully."]);
    } else {
        echo json_encode(["success" => false, "message" => "Failed to update user."]);
    }

// ============================================================
// ACTION: delete
// Called by user.js when admin clicks the Delete button
// ============================================================
} else if ($action == "delete") {

    $id = $_POST["id"];

    if (empty($id)) {
        echo json_encode(["success" => false, "message" => "User ID is required."]);
        exit;
    }

    // Count how many admins exist — protect the last one
    $adminCount = mysqli_num_rows(mysqli_query($conn, "SELECT id FROM users WHERE role = 'admin'"));

    // Get the role of the user being deleted
    $getRole = mysqli_query($conn, "SELECT role FROM users WHERE id = '$id'");
    if (mysqli_num_rows($getRole) == 0) {
        echo json_encode(["success" => false, "message" => "User not found."]);
        exit;
    }

    $userRow = mysqli_fetch_assoc($getRole);

    if ($userRow["role"] == "admin" && $adminCount <= 1) {
        echo json_encode(["success" => false, "message" => "Cannot delete the only admin account."]);
        exit;
    }

    if (mysqli_query($conn, "DELETE FROM users WHERE id = '$id'")) {
        echo json_encode(["success" => true, "message" => "User deleted."]);
    } else {
        echo json_encode(["success" => false, "message" => "Failed to delete user."]);
    }

// ============================================================
// Unknown action
// ============================================================
} else {
    echo json_encode(["success" => false, "message" => "Unknown action."]);
}

mysqli_close($conn);
?>
