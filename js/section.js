
class Section {

    /**
     * @param {string} name      - Section name (e.g. "2IT-A").
     * @param {string} year      - Year level (e.g. "2nd Year").
     * @param {string} teacherId - Employee ID of the teacher assigned to this section.
     */
    constructor(name, year, teacherId) {
        this.name      = name;
        this.year      = year;
        this.teacherId = teacherId;
    }
}


// -----------------------------------------------------------------------------
// SectionManager — business logic and CRUD operations
// Manages all class sections: loading, seeding defaults, adding,
// deleting, and assigning teachers.
// -----------------------------------------------------------------------------
class SectionManager {

    constructor() {
        this.repo     = new StorageManager("pnc_sections");
        this.sections = this.repo.load().map(s => new Section(s.name, s.year, s.teacherId));
        this.seedDefaults(); // Pre-populate default sections on the very first load
    }

    // ---------------------------------------------------------------------------
    // Seed
    // ---------------------------------------------------------------------------

    /**
     * Generates the default set of sections for all programs, year levels, and
     * blocks if they have not been seeded yet. Uses a version key in localStorage
     * to avoid re-seeding on every page load.
     *
     * Default structure: [1–4][IT|CS|IS]-[A|B|C]
     * Example: "1IT-A", "3CS-B", "4IS-C"
     */
    seedDefaults() {
        const SEED_VERSION = 'v3';
        const alreadySeeded = localStorage.getItem('pnc_sections_seeded');
        if (alreadySeeded === SEED_VERSION) return;

        this.sections = [];

        const programs = ['IT', 'CS', 'IS'];
        const years    = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
        const blocks   = ['A', 'B', 'C'];

        years.forEach((yearLabel, yearIndex) => {
            const yearNumber = yearIndex + 1;
            programs.forEach(program => {
                blocks.forEach(block => {
                    this.sections.push(new Section(`${yearNumber}${program}-${block}`, yearLabel, ''));
                });
            });
        });

        this.repo.save(this.sections);
        localStorage.setItem('pnc_sections_seeded', SEED_VERSION);
    }

    // ---------------------------------------------------------------------------
    // Add
    // ---------------------------------------------------------------------------

    /**
     * Reads the section creation form, validates that the name is unique,
     * and adds a new Section to the list. Clears the form on success.
     */
    add() {
        const name      = $('#secName').val().trim();
        const yearLevel = $('#secYear').val();
        const teacherId = $('#secTeacher').val();

        if (!name) return alert("Please enter a section name.");
        if (!yearLevel) return alert("Please select a year level.");

        // Prevent duplicate section names (case-insensitive)
        const isDuplicate = this.sections.some(s => s.name.toLowerCase() === name.toLowerCase());
        if (isDuplicate) return alert("Section name already exists.");

        this.sections.push(new Section(name, yearLevel, teacherId));
        this.repo.save(this.sections);
        app.renderAll();

        // Reset form fields after successful creation
        $('#secName').val('');
        $('#secYear, #secTeacher').val('');

        app.logActivity(`Created section <strong>${name}</strong>`, 'purple');
    }

    // ---------------------------------------------------------------------------
    // Delete
    // ---------------------------------------------------------------------------

    /**
     * Asks for confirmation then permanently removes the section from the list.
     * @param {number} idx - Index of the section in the sections array.
     */
    delete(idx) {
        if (confirm("Delete this section?")) {
            const name = this.sections[idx].name;
            this.sections.splice(idx, 1);
            this.repo.save(this.sections);
            app.renderAll();
            app.logActivity(`Deleted section <strong>${name}</strong>`, 'red');
        }
    }

    // ---------------------------------------------------------------------------
    // Assign Teacher
    // ---------------------------------------------------------------------------

    /**
     * Updates the teacher assignment for a given section and logs the change.
     * Called from the inline teacher dropdown in the sections list.
     * @param {number} idx       - Index of the section in the sections array.
     * @param {string} teacherId - Employee ID of the teacher to assign.
     */
    assignTeacher(idx, teacherId) {
        this.sections[idx].teacherId = teacherId;
        this.repo.save(this.sections);

        // Find the teacher's name for a meaningful activity log entry
        const teacher = app.teacherManager.teachers.find(t => t.employeeId === teacherId);
        app.logActivity(
            `Assigned <strong>${teacher ? teacher.name : 'teacher'}</strong> to <strong>${this.sections[idx].name}</strong>`,
            'blue'
        );

        app.renderSections();
    }
}