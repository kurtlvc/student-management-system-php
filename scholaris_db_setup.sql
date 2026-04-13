-- ============================================
-- Run mu tu sa phpMyAdmin
-- ============================================

CREATE DATABASE scholaris_db;

USE scholaris_db;

-- Users table (for login accounts)
CREATE TABLE users (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL,
    password   VARCHAR(100) NOT NULL,
    role       VARCHAR(20) NOT NULL,
    ref_id     VARCHAR(50),
    created_at DATETIME DEFAULT NOW()
);

-- Students table
CREATE TABLE students (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL,
    student_id VARCHAR(50) NOT NULL,
    section    VARCHAR(50)
);

-- Teachers table
CREATE TABLE teachers (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(100) NOT NULL,
    employee_id VARCHAR(50) NOT NULL,
    department  VARCHAR(100)
);

-- ============================================
-- Default admin account (password: admin123)
-- ============================================
INSERT INTO users (name, email, password, role, ref_id)
VALUES ('Admin', 'admin@scholaris.edu.ph', 'admin123', 'admin', NULL);

-- ============================================
-- Dummy student accounts (password: student123)
-- ============================================
INSERT INTO students (name, email, student_id, section) VALUES
('Maria Santos',   'maria.santos@scholaris.edu.ph',  '202601', '2IT-A'),
('Juan Dela Cruz', 'juan.delacruz@scholaris.edu.ph', '202602', '2IT-A'),
('Ana Reyes',      'ana.reyes@scholaris.edu.ph',     '202603', '2IT-B');

INSERT INTO users (name, email, password, role, ref_id) VALUES
('Maria Santos',   'maria.santos@scholaris.edu.ph',  'student123', 'student', '202601'),
('Juan Dela Cruz', 'juan.delacruz@scholaris.edu.ph', 'student123', 'student', '202602'),
('Ana Reyes',      'ana.reyes@scholaris.edu.ph',     'student123', 'student', '202603');

-- ============================================
-- Dummy teacher accounts (password: teacher123)
-- ============================================
INSERT INTO teachers (name, email, employee_id, department) VALUES
('Sir, Janus Raymond Tan',  'tan@scholaris.edu.ph', '102601', 'College of Computing Studies'),
('Sir, Patrick Ogalesco', 'ogalesco@scholaris.edu.ph',  '102602', 'College of Computing Studies');

INSERT INTO users (name, email, password, role, ref_id) VALUES
('Sir, Janus Raymond Tan',  'tan@scholaris.edu.ph', 'teacher123', 'teacher', '102601'),
('Sir, Patrick Ogalesco', 'ogalesco@scholaris.edu.ph',  'teacher123', 'teacher', '102602');
