
class Student {

    /**
     * @param {string}   name    - Full name of the student.
     * @param {string}   email   - Email address of the student.
     * @param {string}   id      - Unique student ID number.
     * @param {string}   section - Section the student belongs to (e.g. "1IT-A").
     * @param {string[]} courses - Array of course codes the student is enrolled in.
     */
    constructor(name, email, id, section = '', courses = []) {
        this.name            = name;
        this.email           = email;
        this.studentId       = id;
        this.section         = section;
        this.enrolledCourses = courses;
    }
}


// -----------------------------------------------------------------------------
// StudentManager — business logic and CRUD operations
// Manages the student list: loading from storage, adding, editing,
// deleting, and enrolling students in courses.
// -----------------------------------------------------------------------------
class StudentManager {

    constructor() {
        this.repo = new StorageManager("pnc_students");

        // Load saved data and rebuild proper Student instances from plain objects.
        // JSON.parse loses class methods, so we reconstruct each object here.
        this.students = this.repo.load().map(s =>
            new Student(s.name, s.email, s.studentId, s.section || '', s.enrolledCourses)
        );
    }

    // ---------------------------------------------------------------------------
    // Add
    // ---------------------------------------------------------------------------

    /**
     * Reads the student registration form, validates all fields, and adds a new
     * Student to the list if validation passes. Clears the form on success.
     */
    add() {
        const name    = $('#stuName').val().trim();
        const email   = $('#stuEmail').val().trim();
        const id      = $('#stuId').val().trim();
        const section = $('#stuSection').val();

        // Stop if any field fails validation (validator shows the error messages)
        if (!Validator.validateStudent(name, email, id, this.students)) return;

        this.students.push(new Student(name, email, id, section));
        this.repo.save(this.students);
        app.renderAll();

        // Clear form fields and reset validation styling
        $('#stuName, #stuEmail, #stuId').val('');
        $('#stuSection').val('');
        Validator.clearAll(['stuName', 'stuEmail', 'stuId']);

        app.logActivity(`Registered student <strong>${name}</strong>`, 'green');
    }

    // ---------------------------------------------------------------------------
    // Enroll
    // ---------------------------------------------------------------------------

    /**
     * Enrolls a student in a course if they are not already enrolled.
     * Called from the inline dropdown in each student card.
     * @param {number} idx  - Index of the student in the students array.
     * @param {string} code - The course code to enroll the student in.
     */
    enroll(idx, code) {
        if (!code) return;

        if (!this.students[idx].enrolledCourses.includes(code)) {
            this.students[idx].enrolledCourses.push(code);
            this.repo.save(this.students);
            app.renderAll();
            app.logActivity(
                `Enrolled <strong>${this.students[idx].name}</strong> in <strong>${code}</strong>`,
                'blue'
            );
        }
    }

    // ---------------------------------------------------------------------------
    // Edit
    // ---------------------------------------------------------------------------

    /**
     * Opens browser prompts to let the admin update a student's name, email,
     * and optionally remove one of their enrolled course codes.
     * @param {number} idx - Index of the student in the students array.
     */
    edit(idx) {
        const student  = this.students[idx];
        const newName  = prompt("Edit Name:", student.name);
        const newEmail = prompt("Edit Email:", student.email);

        if (newName && newEmail) {
            student.name  = newName;
            student.email = newEmail;

            // Offer to unenroll from a course if the student has any
            if (student.enrolledCourses.length > 0) {
                const codeToRemove = prompt(
                    `Enrolled in: ${student.enrolledCourses.join(', ')}\nEnter code to remove (leave blank to skip):`
                );
                if (codeToRemove) {
                    student.enrolledCourses = student.enrolledCourses.filter(
                        c => c !== codeToRemove.toUpperCase()
                    );
                }
            }

            this.repo.save(this.students);
            app.renderAll();
            app.logActivity(`Updated student <strong>${newName}</strong>`, 'gold');
        }
    }

    // ---------------------------------------------------------------------------
    // Delete
    // ---------------------------------------------------------------------------

    /**
     * Asks for confirmation then permanently removes the student from the list.
     * @param {number} idx - Index of the student in the students array.
     */
    delete(idx) {
        if (confirm("Delete this student? This action cannot be undone.")) {
            const name = this.students[idx].name;
            this.students.splice(idx, 1);
            this.repo.save(this.students);
            app.renderAll();
            app.logActivity(`Removed student <strong>${name}</strong>`, 'red');
        }
    }
}