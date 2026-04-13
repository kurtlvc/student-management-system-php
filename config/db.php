<?php

$host     = "localhost";
$username = "root";   // default XAMPP username
$password = "";       // default XAMPP password (blank)
$database = "scholaris_db";

$conn = mysqli_connect($host, $username, $password, $database);

if (!$conn) {
    die(json_encode([
        "success" => false,
        "message" => "Database connection failed: " . mysqli_connect_error()
    ]));
}

?>
