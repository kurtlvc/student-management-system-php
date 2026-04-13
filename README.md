# Student Management System PHP

## Project Structure

This project is a simple student management system built using PHP and MySQL. Follow the instructions below to set up the project on your local XAMPP server.

## Project Structure
- `api/` - Contains RESTful API endpoints
- `config/` - Contains database configuration files
- `includes/` - Contains shared functions for the application
- `public/` - Contains front-end assets like CSS, JavaScript, and images

## Setup Instructions
1. **Install XAMPP**:
   - Download and install XAMPP from [apachefriends.org](https://www.apachefriends.org/index.html).

2. **Clone this repository**:
   - Use the command `git clone <repository-url>` to clone the project to your local machine.

3. **Create a database**:
   - Open phpMyAdmin from the XAMPP control panel.
   - Create a new database named `student_management_system`.

4. **Configure database settings**:
   - Edit the `config/db.php` file with your database credentials.

5. **Run the project**:
   - Place the project folder inside the `htdocs` directory of your XAMPP installation.
   - Start Apache and MySQL from the XAMPP control panel.
   - Access the project in your browser at `http://localhost/student-management-system/`.

## Directory Structure
```plaintext
student-management-system-php/
├── api/
├── config/
├── includes/
└── public/
```