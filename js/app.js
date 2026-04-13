// =============================================================================
// app.js
// Main application controller.
// Initializes all manager classes, sets up event listeners, handles session
// management and role-based access, and drives all page rendering.
// Depends on: storage.js, validator.js, student.js, teacher.js,
//             section.js, course.js, grades.js
// Author: [Assigned Member]
// =============================================================================

class App {

    constructor() {
        // Instantiate all feature managers
        this.studentManager = new StudentManager();
        this.teacherManager = new TeacherManager();
        this.sectionManager = new SectionManager();
        this.courseManager  = new CourseManager();
        this.gradesManager  = new GradesManager();

        // In-memory log of recent user actions shown on the dashboard feed
        this.activityLog = [];

        this.init();
    }

    // ---------------------------------------------------------------------------
    // Session management
    // ---------------------------------------------------------------------------

    /**
     * Reads the session from sessionStorage. If none exists, redirects to login.
     * @returns {Object|null} The session object, or null if not logged in.
     */
    checkSession() {
        const session = JSON.parse(sessionStorage.getItem('pnc_session') || 'null');
        if (!session) {
            window.location.href = 'login.html';
            return null;
        }
        return session;
    }

    /**
     * Clears the session from sessionStorage and redirects to the login page.
     * Called when the user clicks the Sign Out button.
     */
    logout() {
        if (confirm('Are you sure you want to sign out?')) {
            sessionStorage.removeItem('pnc_session');
            window.location.href = 'login.html';
        }
    }

    // ---------------------------------------------------------------------------
    // Session-driven UI
    // ---------------------------------------------------------------------------

    /**
     * Updates the sidebar with the logged-in user's name, role, and avatar initial.
     * @param {Object} session - The session object from sessionStorage.
     */
    renderSessionUI(session) {
        const roleLabels = { admin: 'Admin', teacher: 'Teacher', student: 'Student' };
        const roleEmoji  = { admin: '🛡️', teacher: '👨‍🏫', student: '🎓' };

        const name = session.name || session.email;
        const role = session.role || 'admin';

        $('#sidebarAvatar').text(name.charAt(0).toUpperCase());
        $('#sidebarUserName').text(name);
        $('#sidebarUserRole').text(`${roleLabels[role] || role} · A.Y. 2025–2026`);
        $('#sessionRole').text(`${roleEmoji[role] || ''} ${roleLabels[role] || role}`);
        $('#sessionName').text(name);
    }

    /**
     * Hides nav links the current role cannot access and wraps navigateTo so
     * direct URL manipulation cannot bypass access restrictions.
     * @param {Object} session - The session object from sessionStorage.
     */
    applyRoleAccess(session) {
        const role = session.role;

        // Define which pages each role is permitted to view
        const access = {
            admin:   ['dashboard', 'students', 'teachers', 'sections', 'courses', 'grades', 'reports', 'settings'],
            teacher: ['dashboard', 'students', 'sections', 'courses', 'grades', 'reports'],
            student: ['dashboard', 'grades', 'reports']
        };
        const allowed = access[role] || ['dashboard'];

        // Hide nav links for pages this role cannot access
        $('.nav-link[data-page]').each(function () {
            const page = $(this).data('page');
            $(this).toggle(allowed.includes(page));
        });

        // Override navigateTo to silently redirect to dashboard for blocked pages
        const originalNavigate = this.navigateTo.bind(this);
        this.navigateTo = function (page) {
            if (!allowed.includes(page)) {
                originalNavigate('dashboard');
                return;
            }
            originalNavigate(page);
        };

        // Add a role-specific CSS class to the body for role-scoped styling
        $('body').addClass(`role-${role}`);

        // Store the student's own ID so their view only shows their own data
        if (role === 'student') {
            this._studentFilter = session.refId;
        }
    }

    // ---------------------------------------------------------------------------
    // Initialization
    // ---------------------------------------------------------------------------

    /**
     * Entry point: checks the session, applies role access, binds all event
     * listeners, renders the initial UI, and navigates to the dashboard.
     */
    init() {
        const session = this.checkSession();
        if (!session) return;

        this.renderSessionUI(session);
        this.applyRoleAccess(session);

        // Sidebar navigation click handler
        $('.nav-link[data-page]').on('click', (e) => {
            this.navigateTo($(e.currentTarget).data('page'));
        });

        // Live search and filter listeners — re-render the relevant list on change
        $('#stuSearch, #stuField').on('input change', () => this.renderStudents());
        $('#tchSearch').on('input', () => this.renderTeachers());
        $('#secSearch, #secYearFilter, #secProgFilter').on('input change', () => this.renderSections());
        $('#crsSearch').on('input', () => this.renderCourses());
        $('#rptSectionFilter, #rptStatusFilter').on('change', () => this.renderPerformanceTable());

        // Real-time validation for the student registration form
        $('#stuName').on('input', () => {
            Validator.validateField('stuName', $('#stuName').val(), null);
        });
        $('#stuEmail').on('input', () => {
            Validator.validateField('stuEmail', $('#stuEmail').val(),
                v => app.studentManager.students.some(s => s.email.toLowerCase() === v.toLowerCase())
                    ? 'Email already registered.' : null
            );
        });
        $('#stuId').on('input', () => {
            Validator.validateField('stuId', $('#stuId').val(),
                v => app.studentManager.students.some(s => s.studentId.toLowerCase() === v.toLowerCase())
                    ? 'Student ID already exists.' : null
            );
        });

        // Real-time validation for the teacher registration form
        $('#tchName').on('input', () => Validator.validateField('tchName', $('#tchName').val(), null));
        $('#tchEmail').on('input', () => {
            Validator.validateField('tchEmail', $('#tchEmail').val(),
                v => app.teacherManager.teachers.some(t => t.email.toLowerCase() === v.toLowerCase())
                    ? 'Email already registered.' : null
            );
        });
        $('#tchId').on('input', () => {
            Validator.validateField('tchId', $('#tchId').val(),
                v => app.teacherManager.teachers.some(t => t.employeeId.toLowerCase() === v.toLowerCase())
                    ? 'Employee ID already exists.' : null
            );
        });

        // Show today's date in the top navigation bar
        const now = new Date();
        $('#topnavDate').text(now.toLocaleDateString('en-PH', {
            weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
        }));

        this.renderAll();
        this.navigateTo('dashboard');
    }

    // ---------------------------------------------------------------------------
    // Navigation
    // ---------------------------------------------------------------------------

    /**
     * Switches the active page view, updates the sidebar highlight and breadcrumb,
     * and triggers any page-specific data loading.
     * @param {string} page - The page key (e.g. 'dashboard', 'students').
     */
    navigateTo(page) {
        // Update sidebar active state
        $('.nav-link').removeClass('active');
        $(`.nav-link[data-page="${page}"]`).addClass('active');

        // Show the target page and hide all others
        $('.page-view').removeClass('active');
        $(`#page-${page}`).addClass('active');

        // Update the breadcrumb label
        const labels = {
            dashboard: 'Dashboard', students: 'Students',   teachers: 'Teachers',
            sections:  'Sections',  courses:  'Subjects',   grades:   'Grades & Attendance',
            reports:   'Reports',   settings: 'Settings'
        };
        $('#breadcrumbCurrent').text(labels[page] || page);

        // Trigger page-specific rendering when switching to data-heavy pages
        if (page === 'dashboard') this.renderDashboard();
        if (page === 'reports')   this.renderReports();
        if (page === 'grades')    this.populateGradeSelects();
    }

    // ---------------------------------------------------------------------------
    // Activity log
    // ---------------------------------------------------------------------------

    /**
     * Prepends a new entry to the activity log and keeps only the 10 most recent.
     * Updates the time labels for older entries and re-renders the feed.
     * @param {string} html - HTML string describing the action (may contain <strong>).
     * @param {string} type - Color key for the dot: 'green', 'blue', 'red', 'gold', 'purple'.
     */
    logActivity(html, type = 'green') {
        const timeLabels = ['Just now', '1m ago', '3m ago', '7m ago', '12m ago', '20m ago'];

        this.activityLog.unshift({ html, type, time: 'Just now' });

        // Push older entries forward through the time label sequence
        this.activityLog.forEach((entry, i) => {
            if (i > 0) entry.time = timeLabels[Math.min(i, timeLabels.length - 1)];
        });

        // Cap the log at 10 entries
        if (this.activityLog.length > 10) this.activityLog.pop();

        this.renderActivity();
    }

    // ---------------------------------------------------------------------------
    // Grade selects
    // ---------------------------------------------------------------------------

    /**
     * Populates the student and subject dropdowns on the Grades page.
     * Filters visible students based on the current user's role:
     * - Students only see themselves.
     * - Teachers only see students in their assigned sections.
     * - Admins see all students.
     */
    populateGradeSelects() {
        const session = this.checkSession();
        const role    = session ? session.role : 'student';

        const studentSelect = $('#gradeStudentSelect').empty().append('<option value="">— Select Student —</option>');

        let students = this.studentManager.students;

        if (role === 'student') {
            // Students can only view their own record
            students = students.filter(s => s.studentId === session.refId);
        } else if (role === 'teacher') {
            // Teachers see only students in sections they are assigned to
            const mySections = this.sectionManager.sections
                .filter(sec => sec.teacherId === session.refId)
                .map(sec => sec.name);
            if (mySections.length > 0) {
                students = students.filter(s => mySections.includes(s.section));
            }
        }

        students.forEach(s => studentSelect.append(
            `<option value="${s.studentId}">${s.name} (${s.studentId})</option>`
        ));

        const courseSelect = $('#gradeSubjectSelect').empty().append('<option value="">— Select Subject —</option>');
        this.courseManager.courses.forEach(c =>
            courseSelect.append(`<option value="${c.code}">${c.code} — ${c.name}</option>`)
        );

        // Hide the grade entry area until the user selects a student and subject
        $('#gradeRecordArea').hide();
        $('#gradeEmptyState').show();
    }

    // ---------------------------------------------------------------------------
    // Render: Dashboard
    // ---------------------------------------------------------------------------

    /**
     * Renders the summary stat cards and the recent-students table on the dashboard.
     */
    renderDashboard() {
        const students = this.studentManager.students;
        const teachers = this.teacherManager.teachers;
        const sections = this.sectionManager.sections;
        const courses  = this.courseManager.courses;

        // Update the four summary count badges
        $('#dashStudents').text(students.length);
        $('#dashTeachers').text(teachers.length);
        $('#dashSections').text(sections.length);
        $('#dashCourses').text(courses.length);

        const tbody     = $('#recentStudentsBody').empty();
        const threshold = parseFloat($('#passThreshold').val()) || 75;

        // Show the 5 most recently added students, newest first
        const recent = [...students].slice(-5).reverse();

        if (!recent.length) {
            tbody.append(`<tr><td colspan="4" style="text-align:center;color:var(--n400);padding:22px 0;">No students yet.</td></tr>`);
        } else {
            recent.forEach(s => {
                const avg        = this.gradesManager.getStudentAvgGrade(s.studentId);
                const isPassing  = avg && parseFloat(avg) >= threshold;
                const gradeLabel = avg
                    ? `<span class="badge ${isPassing ? 'badge-green' : 'badge-danger'}">${avg}</span>`
                    : `<span class="badge badge-gray">N/A</span>`;
                const statusBadge = avg === null
                    ? `<span class="badge badge-gray">No grades</span>`
                    : `<span class="badge ${isPassing ? 'badge-green' : 'badge-danger'}">${isPassing ? 'Passing' : 'Failing'}</span>`;

                const secObj = this.sectionManager.sections.find(sec => sec.name === s.section);
                const secDisplay = s.section
                    ? `<span class="badge badge-purple">${s.section}</span><br>
                       <span style="font-size:0.68rem;color:var(--n500);">${secObj ? secObj.year : ''}</span>`
                    : '<span class="badge badge-gray">—</span>';

                tbody.append(`
                    <tr>
                        <td><strong>${s.name}</strong><br>
                            <span class="badge badge-blue" style="font-size:0.65rem;">${s.studentId}</span></td>
                        <td>${secDisplay}</td>
                        <td>${gradeLabel}</td>
                        <td>${statusBadge}</td>
                    </tr>`);
            });
        }

        this.renderActivity();
    }

    /**
     * Renders the recent activity feed on the dashboard.
     * Shows a placeholder if no actions have been logged yet.
     */
    renderActivity() {
        const list = $('#activityList').empty();

        if (!this.activityLog.length) {
            list.append(`<div class="empty-state"><div class="empty-icon">📋</div><p>No recent activity yet.</p></div>`);
            return;
        }

        this.activityLog.forEach(entry => {
            list.append(`
                <div class="activity-item">
                    <div class="activity-dot ${entry.type}"></div>
                    <div class="activity-text">${entry.html}</div>
                    <div class="activity-time">${entry.time}</div>
                </div>`);
        });
    }

    // ---------------------------------------------------------------------------
    // Render: Students
    // ---------------------------------------------------------------------------

    /**
     * Renders the filtered and searchable list of students.
     * Admins see all students with full controls.
     * Teachers see their students grouped by section with limited controls.
     * Students see only their own record with no controls.
     */
    renderStudents() {
        const query     = $('#stuSearch').val().toLowerCase();
        const field     = $('#stuField').val();
        const container = $('#studentList').empty();
        const session   = this.checkSession();
        const role      = session ? session.role : 'student';

        let students = this.studentManager.students;

        // Filter by role: students see only themselves, teachers see their sections
        if (role === 'student') {
            students = students.filter(s => s.studentId === session.refId);
        } else if (role === 'teacher') {
            const mySections = this.sectionManager.sections
                .filter(sec => sec.teacherId === session.refId)
                .map(sec => sec.name);
            if (mySections.length > 0) {
                students = students.filter(s => mySections.includes(s.section));
            }
        }

        // Apply the search query against the selected field (or all fields)
        const filtered = students.filter(s => {
            if (field === "name")      return s.name.toLowerCase().includes(query);
            if (field === "studentId") return s.studentId.toLowerCase().includes(query);
            if (field === "section")   return (s.section || '').toLowerCase().includes(query);
            return s.name.toLowerCase().includes(query)
                || s.studentId.toLowerCase().includes(query)
                || (s.section || '').toLowerCase().includes(query);
        });

        $('#studentCount').text(`${filtered.length} student(s)`);
        $('#sidebarStudentBadge').text(this.studentManager.students.length);

        // Rebuild the section dropdown in the Add Student form
        const sectionDropdown = $('#stuSection').empty().append('<option value="">— Select Section —</option>');
        this.sectionManager.sections.forEach(s =>
            sectionDropdown.append(`<option value="${s.name}">${s.name} (${s.year})</option>`)
        );

        if (!filtered.length) {
            container.append(`<div class="empty-state"><div class="empty-icon">🔍</div><p>No students found.</p></div>`);
            return;
        }

        const isAdmin   = role === 'admin';
        const isTeacher = role === 'teacher';

        /**
         * Builds the HTML card for a single student.
         * Shows enroll/edit/delete controls for admins only.
         * @param {Student} s - The student object.
         * @returns {string} The card HTML string.
         */
        const buildStudentCard = (s) => {
            const realIdx    = this.studentManager.students.indexOf(s);
            const courseOpts = this.courseManager.courses
                .map(c => `<option value="${c.code}">${c.name} (${c.code})</option>`)
                .join('');
            const courseTags = s.enrolledCourses.length
                ? s.enrolledCourses.map(c => `<span class="badge badge-gold">${c}</span>`).join('')
                : `<span class="badge badge-gray">No subjects</span>`;
            const sectionTag = s.section ? `<span class="badge badge-purple">${s.section}</span>` : '';
            const avg        = this.gradesManager.getStudentAvgGrade(s.studentId);
            const gradeTag   = avg ? `<span class="badge badge-blue">Avg: ${avg}</span>` : '';

            const actionButtons = isAdmin ? `
                <button class="btn-edit"   onclick="app.studentManager.edit(${realIdx})">✏️ Edit</button>
                <button class="btn-delete" onclick="app.studentManager.delete(${realIdx})">🗑 Delete</button>` : '';

            const enrollDropdown = isAdmin ? `
                <select onchange="app.studentManager.enroll(${realIdx}, this.value)">
                    <option value="">＋ Enroll in a subject</option>${courseOpts}
                </select>` : '';

            return `<div class="data-item">
                <div class="item-left">
                    <strong>${s.name} <span class="badge badge-blue">${s.studentId}</span>
                        ${isAdmin ? sectionTag : ''} ${gradeTag}</strong>
                    <small>${s.email}</small>
                    <div class="tags-row">${courseTags}</div>
                    ${enrollDropdown}
                </div>
                <div class="item-actions">${actionButtons}</div>
            </div>`;
        };

        // Teachers see students grouped by section for easier class management
        if (isTeacher) {
            const grouped = {};
            filtered.forEach(s => {
                const key = s.section || '— No Section —';
                if (!grouped[key]) grouped[key] = [];
                grouped[key].push(s);
            });

            Object.keys(grouped).sort().forEach(sectionName => {
                const secObj   = this.sectionManager.sections.find(sec => sec.name === sectionName);
                const stuCount = grouped[sectionName].length;
                container.append(`
                    <div class="section-group-card">
                        <div class="section-group-head">
                            <div>
                                <span class="section-group-title">${sectionName}</span>
                                <span class="badge badge-purple" style="margin-left:8px;">${secObj ? secObj.year : ''}</span>
                            </div>
                            <span class="badge badge-green">${stuCount} student(s)</span>
                        </div>
                        <div class="section-group-body">
                            ${grouped[sectionName].map(s => buildStudentCard(s)).join('')}
                        </div>
                    </div>`);
            });
        } else {
            // Admins and students see a flat, ungrouped list
            filtered.forEach(s => container.append(buildStudentCard(s)));
        }
    }

    // ---------------------------------------------------------------------------
    // Render: Teachers
    // ---------------------------------------------------------------------------

    /**
     * Renders the filtered list of teachers and rebuilds the teacher dropdown
     * used in the Sections form.
     */
    renderTeachers() {
        const query     = ($('#tchSearch').val() || '').toLowerCase();
        const container = $('#teacherList').empty();

        // Update sidebar badge and count label
        $('#sidebarTeacherBadge').text(this.teacherManager.teachers.length);
        $('#teacherCount').text(`${this.teacherManager.teachers.length} teacher(s)`);

        // Rebuild the teacher dropdown in the Add Section form
        const teacherDropdown = $('#secTeacher').empty().append('<option value="">— Select Teacher —</option>');
        this.teacherManager.teachers.forEach(t =>
            teacherDropdown.append(`<option value="${t.employeeId}">${t.name} (${t.employeeId})</option>`)
        );

        // Filter by search query across name, ID, and email
        const filtered = this.teacherManager.teachers.filter(t =>
            t.name.toLowerCase().includes(query)
            || t.employeeId.toLowerCase().includes(query)
            || t.email.toLowerCase().includes(query)
        );

        if (!filtered.length) {
            container.append(`<div class="empty-state"><div class="empty-icon">👨‍🏫</div><p>No teachers found.</p></div>`);
            return;
        }

        filtered.forEach(t => {
            const realIdx       = this.teacherManager.teachers.indexOf(t);
            const handledSecs   = this.sectionManager.sections.filter(s => s.teacherId === t.employeeId);
            const sectionTags   = handledSecs.length
                ? handledSecs.map(s => `<span class="badge badge-purple">${s.name}</span>`).join('')
                : `<span class="badge badge-gray">No sections</span>`;

            container.append(`
                <div class="data-item">
                    <div class="item-left">
                        <strong>${t.name} <span class="badge badge-blue">${t.employeeId}</span></strong>
                        <small>${t.email}${t.department ? ' · ' + t.department : ''}</small>
                        <div class="tags-row">Sections: ${sectionTags}</div>
                    </div>
                    <div class="item-actions">
                        <button class="btn-delete" onclick="app.teacherManager.delete(${realIdx})">🗑 Delete</button>
                    </div>
                </div>`);
        });
    }

    // ---------------------------------------------------------------------------
    // Render: Sections
    // ---------------------------------------------------------------------------

    /**
     * Renders the filtered and searchable list of sections.
     * Admins see all sections with a teacher assignment dropdown.
     * Teachers see only the sections assigned to them.
     */
    renderSections() {
        const query      = ($('#secSearch').val() || '').toLowerCase();
        const yearFilter = $('#secYearFilter').val() || 'all';
        const progFilter = $('#secProgFilter').val() || 'all';
        const container  = $('#sectionList').empty();
        const session    = this.checkSession();
        const role       = session ? session.role : 'admin';
        const isAdmin    = role === 'admin';

        $('#sidebarSectionBadge').text(this.sectionManager.sections.length);

        let sections = this.sectionManager.sections;

        // Teachers only see sections they are assigned to
        if (role === 'teacher') {
            sections = sections.filter(s => s.teacherId === session.refId);
        }

        // Apply search and dropdown filters
        const filtered = sections.filter(s => {
            const matchesQuery   = s.name.toLowerCase().includes(query);
            const matchesYear    = yearFilter === 'all' || s.year === yearFilter;
            const matchesProgram = progFilter === 'all' || s.name.toUpperCase().includes(progFilter);
            return matchesQuery && matchesYear && matchesProgram;
        });

        $('#sectionCount').text(`${filtered.length} section(s)`);

        if (!filtered.length) {
            const emptyMsg = role === 'teacher' ? 'assigned to you' : 'match your filter';
            container.append(`<div class="empty-state"><div class="empty-icon">🏫</div><p>No sections ${emptyMsg}.</p></div>`);
            return;
        }

        const teacherOptions = this.teacherManager.teachers
            .map(t => `<option value="${t.employeeId}">${t.name} (${t.employeeId})</option>`)
            .join('');

        filtered.forEach(s => {
            const realIdx  = this.sectionManager.sections.indexOf(s);
            const teacher  = this.teacherManager.teachers.find(t => t.employeeId === s.teacherId);
            const stuCount = this.studentManager.students.filter(st => st.section === s.name).length;

            // Admins get a live dropdown to assign teachers; others see the teacher's name
            const teacherCell = isAdmin
                ? `<div style="display:flex;align-items:center;gap:6px;flex:1;min-width:200px;">
                       <span style="font-size:0.76rem;color:var(--n600);white-space:nowrap;">Assign Teacher:</span>
                       <select onchange="app.sectionManager.assignTeacher(${realIdx}, this.value)"
                           style="flex:1;font-size:0.78rem;padding:4px 8px;">
                           <option value="">— Unassigned —</option>
                           ${teacherOptions}
                       </select>
                   </div>`
                : `<span style="font-size:0.78rem;color:var(--n600);">👨‍🏫 ${teacher ? teacher.name : '<em>Unassigned</em>'}</span>`;

            container.append(`
                <div class="data-item">
                    <div class="item-left" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
                        <div>
                            <strong>${s.name} <span class="badge badge-purple">${s.year}</span></strong>
                            <small>${stuCount} student(s)</small>
                        </div>
                        ${teacherCell}
                    </div>
                    <div class="item-actions">
                        <span class="badge ${teacher ? 'badge-green' : 'badge-gray'}" style="font-size:0.7rem;">
                            ${teacher ? '✓ ' + teacher.name : 'No teacher'}
                        </span>
                    </div>
                </div>`);

            // Set the dropdown's current value to match the stored teacher assignment
            if (isAdmin) container.find('select').last().val(s.teacherId || '');
        });
    }

    // ---------------------------------------------------------------------------
    // Render: Courses
    // ---------------------------------------------------------------------------

    /**
     * Renders the filtered list of courses/subjects with enrollment counts.
     */
    renderCourses() {
        const query     = ($('#crsSearch').val() || '').toLowerCase();
        const container = $('#courseList').empty();

        $('#sidebarCourseBadge').text(this.courseManager.courses.length);

        const filtered = this.courseManager.courses.filter(c =>
            c.name.toLowerCase().includes(query) || c.code.toLowerCase().includes(query)
        );

        $('#courseCount').text(`${filtered.length} subject(s)`);

        if (!this.courseManager.courses.length) {
            container.append(`<div class="empty-state"><div class="empty-icon">📚</div><p>No subjects yet.</p></div>`);
            return;
        }
        if (!filtered.length) {
            container.append(`<div class="empty-state"><div class="empty-icon">🔍</div><p>No subjects match your search.</p></div>`);
            return;
        }

        filtered.forEach(c => {
            const realIdx     = this.courseManager.courses.indexOf(c);
            const enrollCount = this.studentManager.students.filter(s => s.enrolledCourses.includes(c.code)).length;

            container.append(`
                <div class="data-item">
                    <div class="item-left" style="display:flex;align-items:center;">
                        <span class="course-code-pill">${c.code}</span>
                        <div>
                            <strong>${c.name} <span class="badge badge-blue">${c.units || 3} unit(s)</span></strong>
                            <small>${enrollCount} student(s) enrolled</small>
                        </div>
                    </div>
                    <div class="item-actions">
                        <button class="btn-edit"   onclick="app.courseManager.removeStudent(${realIdx})">👤 Manage</button>
                        <button class="btn-delete" onclick="app.courseManager.delete(${realIdx})">🗑 Delete</button>
                    </div>
                </div>`);
        });
    }

    // ---------------------------------------------------------------------------
    // Render: Reports
    // ---------------------------------------------------------------------------

    /**
     * Renders the full reports page: enrollment stats, grade averages,
     * animated bar chart, and the student performance table.
     */
    renderReports() {
        const students = this.studentManager.students;
        const courses  = this.courseManager.courses;
        const teachers = this.teacherManager.teachers;

        const total       = students.length;
        const totalEnroll = students.reduce((sum, s) => sum + s.enrolledCourses.length, 0);
        const fullLoad    = students.filter(s => s.enrolledCourses.length >= 3).length;
        const noEnroll    = students.filter(s => s.enrolledCourses.length === 0).length;
        const avgLoad     = total ? (totalEnroll / total).toFixed(1) : 0;

        const graded    = students.filter(s => this.gradesManager.getStudentAvgGrade(s.studentId) !== null).length;
        const allAvgs   = students
            .map(s => this.gradesManager.getStudentAvgGrade(s.studentId))
            .filter(Boolean)
            .map(Number);
        const classAvg  = allAvgs.length
            ? (allAvgs.reduce((a, b) => a + b, 0) / allAvgs.length).toFixed(2)
            : '—';

        // Update report stat cards
        $('#rptTotalStudents').text(total);
        $('#rptTotalTeachers').text(teachers.length);
        $('#rptTotalCourses').text(courses.length);
        $('#rptTotalEnr').text(totalEnroll);
        $('#rptAvgLoad').text(avgLoad);
        $('#rptFullLoad').text(fullLoad);
        $('#rptNoEnr').text(noEnroll);
        $('#rptWithGrades').text(graded);
        $('#rptClassAvg').text(classAvg);

        // Populate the section filter dropdown with all available sections
        const sectionFilter = $('#rptSectionFilter').empty().append('<option value="all">All Sections</option>');
        this.sectionManager.sections.forEach(s =>
            sectionFilter.append(`<option value="${s.name}">${s.name}</option>`)
        );

        // Draw the animated enrollment bar chart for each course
        const barsContainer = $('#courseEnrollBars').empty();
        if (!courses.length) {
            barsContainer.append(`<div class="empty-state"><div class="empty-icon">📊</div><p>No subjects to report yet.</p></div>`);
        } else {
            const enrollCounts = courses.map(c =>
                students.filter(s => s.enrolledCourses.includes(c.code)).length
            );
            const maxCount = Math.max(...enrollCounts, 1); // Avoid division by zero
            const barTargets = [];

            courses.forEach((c, i) => {
                const count   = enrollCounts[i];
                const pct     = Math.round((count / maxCount) * 100);
                barTargets.push(pct);

                barsContainer.append(`
                    <div class="report-row">
                        <span class="r-label">
                            <span class="course-code-pill" style="margin-right:8px;">${c.code}</span>${c.name}
                        </span>
                        <div class="progress-bar-wrap"><div class="progress-bar" style="width:0%"></div></div>
                        <span class="r-val">${count}</span>
                    </div>`);
            });

            // Animate bars into their target widths after the DOM has settled
            setTimeout(() => {
                barsContainer.find('.progress-bar').each(function (i) {
                    $(this).css('width', barTargets[i] + '%');
                });
            }, 80);
        }

        this.renderPerformanceTable();
    }

    /**
     * Renders the student performance table with per-term grade averages,
     * attendance percentages, and pass/fail status.
     * Respects the active section and status filter dropdowns.
     */
    renderPerformanceTable() {
        const students    = this.studentManager.students;
        const secFilter   = $('#rptSectionFilter').val() || 'all';
        const statusFilter = $('#rptStatusFilter').val() || 'all';
        const threshold   = parseFloat($('#passThreshold').val()) || 75;
        const tbody       = $('#performanceBody').empty();

        let filtered = students;
        if (secFilter !== 'all') filtered = filtered.filter(s => s.section === secFilter);

        // Compute per-term averages and overall pass/fail status for each student
        filtered = filtered.map(s => {
            const records  = s.enrolledCourses
                .map(code => this.gradesManager.getRecord(s.studentId, code))
                .filter(Boolean);

            const prelims  = records.map(r => r.prelim) .filter(v => v !== null && v !== undefined && v !== '');
            const midterms = records.map(r => r.midterm).filter(v => v !== null && v !== undefined && v !== '');
            const finals   = records.map(r => r.finals) .filter(v => v !== null && v !== undefined && v !== '');

            const avg = (arr) => arr.length
                ? (arr.reduce((a, b) => a + parseFloat(b), 0) / arr.length).toFixed(1)
                : null;

            const avgP   = avg(prelims);
            const avgM   = avg(midterms);
            const avgF   = avg(finals);
            const overall = this.gradesManager.getStudentAvgGrade(s.studentId);
            const attd    = this.gradesManager.getStudentAttendancePct(s.studentId);

            let status;
            if (overall === null)                        status = 'incomplete';
            else if (parseFloat(overall) >= threshold)   status = 'passed';
            else                                         status = 'failed';

            return { ...s, avg: overall, avgP, avgM, avgF, attd, status };
        });

        if (statusFilter !== 'all') filtered = filtered.filter(s => s.status === statusFilter);

        const passed = filtered.filter(s => s.status === 'passed').length;
        const failed = filtered.filter(s => s.status === 'failed').length;
        $('#rptPassed').text(passed);
        $('#rptFailed').text(failed);

        if (!filtered.length) {
            tbody.append(`<tr><td colspan="10" style="text-align:center;color:var(--n400);padding:22px;">No records match the selected filters.</td></tr>`);
            return;
        }

        // Badge color map for each pass/fail status
        const statusBadge = { passed: 'badge-green', failed: 'badge-danger', incomplete: 'badge-gray' };

        filtered.forEach(s => {
            const courseTags = s.enrolledCourses.length > 0
                ? s.enrolledCourses.map(c => `<span class="badge badge-gold">${c}</span>`).join(' ')
                : '—';
            tbody.append(`
                <tr>
                    <td><strong>${s.name}</strong></td>
                    <td><span class="badge badge-blue">${s.studentId}</span></td>
                    <td>${s.section ? `<span class="badge badge-purple">${s.section}</span>` : '—'}</td>
                    <td>${courseTags}</td>
                    <td>${s.avgP  !== null ? s.avgP  : '—'}</td>
                    <td>${s.avgM  !== null ? s.avgM  : '—'}</td>
                    <td>${s.avgF  !== null ? s.avgF  : '—'}</td>
                    <td><strong>${s.avg !== null ? s.avg : '—'}</strong></td>
                    <td>${s.attd  !== null ? s.attd + '%' : '—'}</td>
                    <td><span class="badge ${statusBadge[s.status]}">${s.status.toUpperCase()}</span></td>
                </tr>`);
        });
    }

    /**
     * Triggers the browser's print dialog for the current report view.
     */
    printReport() {
        window.print();
    }

    // ---------------------------------------------------------------------------
    // Render all
    // ---------------------------------------------------------------------------

    /**
     * Re-renders every page section and updates all sidebar badges.
     * Called after any data mutation to keep the entire UI in sync.
     */
    renderAll() {
        this.renderStudents();
        this.renderTeachers();
        this.renderSections();
        this.renderCourses();
        this.renderDashboard();

        // Refresh the settings page user info line
        const session = this.checkSession();
        if (session) $('#settingsUser').text(`${session.name} (${session.role})`);
    }
}


// =============================================================================
// Entry point — initialize the app once the DOM is fully loaded
// =============================================================================
$(document).ready(() => {
    window.app = new App();
});