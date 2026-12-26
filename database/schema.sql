-- ============================================================================
-- CampusLedger — Student Management System
-- MySQL Database Schema & Sample Seed Data
-- ============================================================================

CREATE DATABASE IF NOT EXISTS student_management_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management_db;

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  roll_number VARCHAR(32) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(32) NOT NULL,
  department VARCHAR(80) NOT NULL,
  year_of_study INT NOT NULL CHECK (year_of_study BETWEEN 1 AND 4),
  gpa DECIMAL(3, 2) NULL CHECK (gpa IS NULL OR (gpa >= 0.00 AND gpa <= 4.00)),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Five sample records for immediate testing
INSERT INTO students (roll_number, full_name, email, phone, department, year_of_study, gpa)
VALUES
  ('CS-2026-001', 'Ananya Krishnan', 'ananya.krishnan@campus.edu', '+1 415 555 0142', 'Computer Science', 4, 3.92),
  ('DS-2026-014', 'Marcus Chen', 'marcus.chen@campus.edu', '+1 415 555 0189', 'Data Science', 3, 3.74),
  ('EC-2026-008', 'Priya Nair', 'priya.nair@campus.edu', '+1 415 555 0126', 'Electronics & Communication', 2, 3.58),
  ('ME-2026-021', 'Daniel Brooks', 'daniel.brooks@campus.edu', '+1 415 555 0194', 'Mechanical Engineering', 3, 3.21),
  ('IT-2026-005', 'Sofia Alvarez', 'sofia.alvarez@campus.edu', '+1 415 555 0167', 'Information Technology', 1, 3.65)
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  phone = VALUES(phone),
  department = VALUES(department),
  year_of_study = VALUES(year_of_study),
  gpa = VALUES(gpa);
