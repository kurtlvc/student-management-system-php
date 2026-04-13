
class GradesManager {

    constructor() {
        this.repo    = new StorageManager("pnc_grades");
        // Each record is an object: { studentId, courseCode, prelim, midterm, finals, attendance[] }
        this.records = this.repo.load();
    }

    // ---------------------------------------------------------------------------
    // Record lookup helpers
    // ---------------------------------------------------------------------------

    /**
     * Finds and returns the grade record for a specific student-course pair.
     * Returns null if no record exists yet.
     * @param {string} studentId  - The student's ID.
     * @param {string} courseCode - The course/subject code.
     * @returns {Object|null}
     */
    getRecord(studentId, courseCode) {
        return this.records.find(r => r.studentId === studentId && r.courseCode === courseCode) || null;
    }

    // ---------------------------------------------------------------------------
    // Load grade form
    // ---------------------------------------------------------------------------

    /**
     * Loads grade and attendance data into the form for the selected student and course.
     * Populates the student info banner and the three grade inputs.
     * Sets today's date in the attendance date picker and renders existing records.
     */
    load() {
        const studentId  = $('#gradeStudentSelect').val();
        const courseCode = $('#gradeSubjectSelect').val();

        if (!studentId || !courseCode) {
            return alert("Please select both a student and a subject.");
        }

        const student = app.studentManager.students.find(s => s.studentId === studentId);
        const course  = app.courseManager.courses.find(c => c.code === courseCode);
        if (!student || !course) return;

        const record = this.getRecord(studentId, courseCode);

        // Show the student name, ID, and subject name above the grade inputs
        $('#gradeStudentInfo').html(`
            <strong>${student.name}</strong> &nbsp;<span class="badge badge-blue">${student.studentId}</span>
            &nbsp;|&nbsp; Subject: <strong>${course.code} — ${course.name}</strong>
        `);

        // Populate grade inputs with existing values, or blank if no record yet
        $('#gradePrelim').val(record ? record.prelim : '');
        $('#gradeMidterm').val(record ? record.midterm : '');
        $('#gradeFinals').val(record ? record.finals : '');
        this.updateComputed();

        // Default the attendance date picker to today
        const today = new Date().toISOString().split('T')[0];
        $('#attendDate').val(today);

        this.renderAttendance(record);

        // Show the grade entry area and hide the empty-state placeholder
        $('#gradeRecordArea').show();
        $('#gradeEmptyState').hide();

        // Recompute the displayed average whenever any grade input changes
        $('#gradePrelim, #gradeMidterm, #gradeFinals').off('input').on('input', () => this.updateComputed());
    }

    // ---------------------------------------------------------------------------
    // Grade average preview
    // ---------------------------------------------------------------------------

    /**
     * Computes and displays the running average of prelim, midterm, and finals
     * in the computed-grade box. Color is green if passing, red if failing.
     */
    updateComputed() {
        const prelim  = parseFloat($('#gradePrelim').val());
        const midterm = parseFloat($('#gradeMidterm').val());
        const finals  = parseFloat($('#gradeFinals').val());
        const box     = $('#computedGrade');

        if (!isNaN(prelim) && !isNaN(midterm) && !isNaN(finals)) {
            const average   = ((prelim + midterm + finals) / 3).toFixed(2);
            const threshold = parseFloat($('#passThreshold').val()) || 75;
            const isPassing = parseFloat(average) >= threshold;

            // Green text for passing, red for failing
            box.text(average).css('color', isPassing ? 'var(--green-mid)' : 'var(--danger)');
        } else {
            // Show a dash when the inputs are incomplete
            box.text('—').css('color', 'var(--n500)');
        }
    }

    // ---------------------------------------------------------------------------
    // Save grades
    // ---------------------------------------------------------------------------

    /**
     * Saves or updates the grade record for the currently loaded student and course.
     * Validates that all three grade fields are filled and within the 0–100 range.
     */
    save() {
        const studentId  = $('#gradeStudentSelect').val();
        const courseCode = $('#gradeSubjectSelect').val();
        const prelim     = parseFloat($('#gradePrelim').val());
        const midterm    = parseFloat($('#gradeMidterm').val());
        const finals     = parseFloat($('#gradeFinals').val());

        if (!studentId || !courseCode) return alert("No student/subject loaded.");
        if ([prelim, midterm, finals].some(isNaN)) return alert("Please fill in all three grade fields.");
        if ([prelim, midterm, finals].some(v => v < 0 || v > 100)) {
            return alert("Grades must be between 0 and 100.");
        }

        let record = this.getRecord(studentId, courseCode);

        if (record) {
            // Update the existing record in place
            record.prelim  = prelim;
            record.midterm = midterm;
            record.finals  = finals;
        } else {
            // Create a brand-new record with an empty attendance array
            record = { studentId, courseCode, prelim, midterm, finals, attendance: [] };
            this.records.push(record);
        }

        this.repo.save(this.records);
        this.updateComputed();

        const student = app.studentManager.students.find(s => s.studentId === studentId);
        app.logActivity(`Saved grades for <strong>${student ? student.name : studentId}</strong> — ${courseCode}`, 'gold');

        alert("Grade saved successfully!");
    }

    // ---------------------------------------------------------------------------
    // Attendance
    // ---------------------------------------------------------------------------

    /**
     * Adds a new attendance entry for the currently loaded student-course pair.
     * Warns the admin if an entry for the same date already exists and offers
     * to overwrite it.
     */
    addAttendance() {
        const studentId  = $('#gradeStudentSelect').val();
        const courseCode = $('#gradeSubjectSelect').val();

        if (!studentId || !courseCode) return alert("No student/subject loaded.");

        const date    = $('#attendDate').val();
        const status  = $('#attendStatus').val();
        const remarks = $('#attendRemarks').val().trim();

        if (!date) return alert("Please select a date.");

        let record = this.getRecord(studentId, courseCode);

        // If no grade record exists yet, create a shell so attendance can still be saved
        if (!record) {
            record = { studentId, courseCode, prelim: null, midterm: null, finals: null, attendance: [] };
            this.records.push(record);
        }

        // Warn and offer to overwrite if this date already has an entry
        if (record.attendance.some(a => a.date === date)) {
            if (!confirm("Attendance for this date already exists. Overwrite?")) return;
            record.attendance = record.attendance.filter(a => a.date !== date);
        }

        record.attendance.push({ date, status, remarks });

        // Keep entries sorted newest-first for readability
        record.attendance.sort((a, b) => new Date(b.date) - new Date(a.date));

        this.repo.save(this.records);
        this.renderAttendance(record);

        $('#attendRemarks').val(''); // Clear remarks field for the next entry
        app.logActivity(`Logged attendance for <strong>${studentId}</strong> — ${date}: ${status}`, 'blue');
    }

    /**
     * Renders the attendance list and summary stats for a given grade record.
     * Shows a placeholder message when there are no entries yet.
     * @param {Object|null} record - The grade record containing the attendance array.
     */
    renderAttendance(record) {
        const list = $('#attendanceList').empty();

        if (!record || !record.attendance || !record.attendance.length) {
            list.append(`<div class="empty-state" style="padding:16px;"><p>No attendance records yet.</p></div>`);
            $('#attendSummary').text('');
            return;
        }

        // Calculate attendance summary counts
        const total   = record.attendance.length;
        const present = record.attendance.filter(a => a.status === 'present').length;
        const late    = record.attendance.filter(a => a.status === 'late').length;
        const absent  = record.attendance.filter(a => a.status === 'absent').length;

        // Attendance percentage counts present and late as "attended"
        const attendancePct = Math.round(((present + late) / total) * 100);
        $('#attendSummary').html(
            `<span class="badge badge-green">${attendancePct}% attendance</span> &nbsp; ${present}P · ${late}L · ${absent}A`
        );

        // Badge color map for each attendance status
        const statusColors = { present: 'badge-green', absent: 'badge-danger', late: 'badge-gold', excused: 'badge-blue' };

        record.attendance.forEach((entry, idx) => {
            list.append(`
                <div class="data-item" style="padding:7px 10px;">
                    <div class="item-left">
                        <strong style="font-size:0.8rem;">${entry.date}</strong>
                        <small>${entry.remarks || '—'}</small>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span class="badge ${statusColors[entry.status] || 'badge-gray'}">${entry.status.toUpperCase()}</span>
                        <button class="btn-delete" style="font-size:0.65rem;padding:3px 6px;"
                            onclick="app.gradesManager.deleteAttendance('${$('#gradeStudentSelect').val()}','${$('#gradeSubjectSelect').val()}',${idx})">
                            ✕
                        </button>
                    </div>
                </div>`);
        });
    }

    /**
     * Removes a single attendance entry by index, then re-renders the attendance list.
     * @param {string} studentId  - The student's ID.
     * @param {string} courseCode - The course code.
     * @param {number} idx        - Index of the attendance entry to remove.
     */
    deleteAttendance(studentId, courseCode, idx) {
        const record = this.getRecord(studentId, courseCode);
        if (record) {
            record.attendance.splice(idx, 1);
            this.repo.save(this.records);
            this.renderAttendance(record);
        }
    }

    // ---------------------------------------------------------------------------
    // Summary getters (used by Reports and Dashboard)
    // ---------------------------------------------------------------------------

    /**
     * Returns the overall average grade across all subjects for a student.
     * Only includes subjects where prelim has been recorded.
     * @param {string} studentId - The student's ID.
     * @returns {string|null} The average as a 2-decimal string, or null if no grades.
     */
    getStudentAvgGrade(studentId) {
        const graded = this.records.filter(r => r.studentId === studentId && r.prelim !== null);
        if (!graded.length) return null;

        const total = graded.reduce((sum, r) => sum + (r.prelim + r.midterm + r.finals) / 3, 0);
        return (total / graded.length).toFixed(2);
    }

    /**
     * Returns the overall attendance percentage across all subjects for a student.
     * Present and late entries both count as "attended".
     * @param {string} studentId - The student's ID.
     * @returns {number|null} A rounded percentage (0–100), or null if no attendance data.
     */
    getStudentAttendancePct(studentId) {
        const studentRecords = this.records.filter(r => r.studentId === studentId);
        const allEntries     = studentRecords.flatMap(r => r.attendance || []);

        if (!allEntries.length) return null;

        const attended = allEntries.filter(a => a.status === 'present' || a.status === 'late').length;
        return Math.round((attended / allEntries.length) * 100);
    }
}