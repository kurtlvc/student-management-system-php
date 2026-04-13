
class Teacher {

    /**
     * @param {string} name   - Full name of the teacher.
     * @param {string} email  - Email address of the teacher.
     * @param {string} id     - Unique employee ID.
     * @param {string} dept   - Department the teacher belongs to (optional).
     */
    constructor(name, email, id, dept = '') {
        this.name       = name;
        this.email      = email;
        this.employeeId = id;
        this.department = dept;
    }
}


// -----------------------------------------------------------------------------
// TeacherManager — business logic and CRUD operations
// Manages the teacher list: loading from storage, adding, and deleting.
// -----------------------------------------------------------------------------
class TeacherManager {

    constructor() {
        this.repo = new StorageManager("pnc_teachers");

        // Load saved data and rebuild proper Teacher instances from plain objects.
        // JSON.parse loses class methods, so we reconstruct each object here.
        this.teachers = this.repo.load().map(t =>
            new Teacher(t.name, t.email, t.employeeId, t.department)
        );
    }

    // ---------------------------------------------------------------------------
    // Add
    // ---------------------------------------------------------------------------

    /**
     * Reads the teacher registration form, validates all fields, and adds a new
     * Teacher to the list if validation passes. Clears the form on success.
     */
    add() {
        const name  = $('#tchName').val().trim();
        const email = $('#tchEmail').val().trim();
        const id    = $('#tchId').val().trim();
        const dept  = $('#tchDept').val().trim();

        // Stop if any field fails validation (validator shows the error messages)
        if (!Validator.validateTeacher(name, email, id, this.teachers)) return;

        this.teachers.push(new Teacher(name, email, id, dept));
        this.repo.save(this.teachers);
        app.renderAll();

        // Clear all teacher form fields after successful registration
        $('#tchName, #tchEmail, #tchId, #tchDept').val('');
        Validator.clearAll(['tchName', 'tchEmail', 'tchId']);

        app.logActivity(`Registered teacher <strong>${name}</strong>`, 'blue');
    }

    // ---------------------------------------------------------------------------
    // Delete
    // ---------------------------------------------------------------------------

    /**
     * Asks for confirmation then permanently removes the teacher from the list.
     * @param {number} idx - Index of the teacher in the teachers array.
     */
    delete(idx) {
        if (confirm("Delete this teacher record?")) {
            const name = this.teachers[idx].name;
            this.teachers.splice(idx, 1);
            this.repo.save(this.teachers);
            app.renderAll();
            app.logActivity(`Removed teacher <strong>${name}</strong>`, 'red');
        }
    }
}