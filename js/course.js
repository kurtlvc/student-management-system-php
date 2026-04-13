
class Course {

    /**
     * @param {string} name  - Full name of the subject (e.g. "Web Development").
     * @param {string} code  - Unique subject code (e.g. "IT301").
     * @param {number} units - Number of academic units (defaults to 3).
     */
    constructor(name, code, units = 3) {
        this.name  = name;
        this.code  = code;
        this.units = units;
    }
}


// -----------------------------------------------------------------------------
// CourseManager — business logic and CRUD operations
// Manages the course list: loading from storage, adding, deleting,
// and removing specific students from a course's enrollment.
// -----------------------------------------------------------------------------
class CourseManager {

    constructor() {
        this.repo = new StorageManager("pnc_courses");

        // Load saved data and rebuild proper Course instances from plain objects.
        // JSON.parse loses class methods, so we reconstruct each object here.
        this.courses = this.repo.load().map(c => new Course(c.name, c.code, c.units || 3));
    }

    // ---------------------------------------------------------------------------
    // Add
    // ---------------------------------------------------------------------------

    /**
     * Reads the subject creation form, validates that the code is unique,
     * and adds a new Course to the list. Clears the form on success.
     */
    add() {
        const name  = $('#crsName').val().trim();
        const code  = $('#crsCode').val().trim().toUpperCase();
        const units = parseInt($('#crsUnits').val()) || 3;

        if (!name || !code) return alert("Please fill in both fields.");

        // Prevent duplicate subject codes (already uppercased for consistency)
        if (this.courses.some(x => x.code === code)) {
            return alert("Subject code already exists.");
        }

        this.courses.push(new Course(name, code, units));
        this.repo.save(this.courses);
        app.renderAll();

        // Clear the input fields after a successful add
        $('#crsName, #crsCode').val('');

        app.logActivity(`Created subject <strong>${code}: ${name}</strong>`, 'blue');
    }

    // ---------------------------------------------------------------------------
    // Delete
    // ---------------------------------------------------------------------------

    /**
     * Asks for confirmation, then removes the course and unenrolls every student
     * who was enrolled in it, keeping the student data consistent.
     * @param {number} idx - Index of the course in the courses array.
     */
    delete(idx) {
        const course = this.courses[idx];

        if (confirm(`Delete subject "${course.code}: ${course.name}"? This will also unenroll all students from it.`)) {
            // Remove this course code from every student's enrolledCourses array
            app.studentManager.students.forEach(student => {
                student.enrolledCourses = student.enrolledCourses.filter(code => code !== course.code);
            });
            app.studentManager.repo.save(app.studentManager.students);

            this.courses.splice(idx, 1);
            this.repo.save(this.courses);
            app.renderAll();

            app.logActivity(`Deleted subject <strong>${course.code}: ${course.name}</strong>`, 'red');
        }
    }

    // ---------------------------------------------------------------------------
    // Remove a student from a course
    // ---------------------------------------------------------------------------

    /**
     * Prompts the admin to enter a student name, then removes that student from
     * the specified course's enrollment list.
     * @param {number} courseIdx - Index of the course in the courses array.
     */
    removeStudent(courseIdx) {
        const code     = this.courses[courseIdx].code;
        const enrolled = app.studentManager.students.filter(s => s.enrolledCourses.includes(code));

        if (!enrolled.length) return alert("No students enrolled in this subject.");

        const studentNames = enrolled.map(s => s.name).join('\n');
        const targetName   = prompt(`Students in ${code}:\n${studentNames}\nEnter exact name to remove:`);

        const student = app.studentManager.students.find(s => s.name === targetName);
        if (student) {
            student.enrolledCourses = student.enrolledCourses.filter(c => c !== code);
            app.studentManager.repo.save(app.studentManager.students);
            app.renderAll();
            app.logActivity(`Removed <strong>${targetName}</strong> from <strong>${code}</strong>`, 'red');
        }
    }
}