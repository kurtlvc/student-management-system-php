
class Validator {

    // ---------------------------------------------------------------------------
    // Validation rules for each form field.
    // Each rule has a test function and a message to show if the test fails.
    // ---------------------------------------------------------------------------
    static rules = {
        stuName: [
            { test: v => v.trim().length > 0,  msg: 'Full name is required.' },
            { test: v => v.trim().length >= 2, msg: 'Name must be at least 2 characters.' },
            { test: v => /^[a-zA-Z\s\-'.]+$/.test(v.trim()), msg: 'Name can only contain letters.' }
        ],
        stuEmail: [
            { test: v => v.trim().length > 0, msg: 'Email address is required.' },
            { test: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), msg: 'Enter a valid email address.' }
        ],
        stuId: [
            { test: v => v.trim().length > 0,  msg: 'Student ID is required.' },
            { test: v => v.trim().length >= 4, msg: 'Student ID must be at least 4 digits.' },
            { test: v => /^[0-9]+$/.test(v.trim()), msg: 'Student ID must contain numbers only.' }
        ],
        tchName: [
            { test: v => v.trim().length > 0,  msg: 'Full name is required.' },
            { test: v => v.trim().length >= 2, msg: 'Name must be at least 2 characters.' }
        ],
        tchEmail: [
            { test: v => v.trim().length > 0, msg: 'Email address is required.' },
            { test: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), msg: 'Enter a valid email address.' }
        ],
        tchId: [
            { test: v => v.trim().length > 0, msg: 'Employee ID is required.' }
        ]
    };

    // ---------------------------------------------------------------------------
    // Core field validation
    // ---------------------------------------------------------------------------

    /**
     * Runs all rules for a given field and shows error or success feedback.
     * An optional extraCheck function can be passed for duplicate detection.
     * @param {string} fieldId - The HTML element ID of the input.
     * @param {string} value   - The current value of the input.
     * @param {Function|null} extraCheck - Optional function that returns an error string or null.
     * @returns {boolean} True if the field passes all rules, false otherwise.
     */
    static validateField(fieldId, value, extraCheck) {
        const rules = this.rules[fieldId] || [];
        const msgEl = $(`#${fieldId}-msg`);
        const input = $(`#${fieldId}`);

        // Run each rule in order and stop at the first failure
        for (const rule of rules) {
            if (!rule.test(value)) {
                this.setInvalid(input, msgEl, rule.msg);
                return false;
            }
        }

        // Run the optional duplicate/custom check after built-in rules pass
        if (extraCheck) {
            const errorMessage = extraCheck(value.trim());
            if (errorMessage) {
                this.setInvalid(input, msgEl, errorMessage);
                return false;
            }
        }

        this.setValid(input, msgEl);
        return true;
    }

    // ---------------------------------------------------------------------------
    // Student form validation
    // ---------------------------------------------------------------------------

    /**
     * Validates all three student form fields at once.
     * Also checks for duplicate email and student ID against existing records.
     * Applies a shake animation to any field that fails.
     * @param {string} name     - Value from the name input.
     * @param {string} email    - Value from the email input.
     * @param {string} id       - Value from the student ID input.
     * @param {Array}  students - The current list of Student objects for duplicate checks.
     * @returns {boolean} True if all fields are valid.
     */
    static validateStudent(name, email, id, students) {
        const dupEmail = v => students.some(s => s.email.toLowerCase() === v.toLowerCase())
            ? 'Email already registered.' : null;
        const dupId    = v => students.some(s => s.studentId.toLowerCase() === v.toLowerCase())
            ? 'Student ID already exists.' : null;

        const results = [
            this.validateField('stuName',  name,  null),
            this.validateField('stuEmail', email, dupEmail),
            this.validateField('stuId',    id,    dupId)
        ];

        // Shake animation on any invalid field to draw the user's attention
        const fieldIds = ['stuName', 'stuEmail', 'stuId'];
        results.forEach((isValid, i) => {
            if (!isValid) {
                $(`#${fieldIds[i]}`).addClass('shake');
                setTimeout(() => $(`#${fieldIds[i]}`).removeClass('shake'), 400);
            }
        });

        return results.every(Boolean);
    }

    // ---------------------------------------------------------------------------
    // Teacher form validation
    // ---------------------------------------------------------------------------

    /**
     * Validates all three teacher form fields at once.
     * Also checks for duplicate email and employee ID against existing records.
     * Applies a shake animation to any field that fails.
     * @param {string} name     - Value from the name input.
     * @param {string} email    - Value from the email input.
     * @param {string} id       - Value from the employee ID input.
     * @param {Array}  teachers - The current list of Teacher objects for duplicate checks.
     * @returns {boolean} True if all fields are valid.
     */
    static validateTeacher(name, email, id, teachers) {
        const dupEmail = v => teachers.some(t => t.email.toLowerCase() === v.toLowerCase())
            ? 'Email already registered.' : null;
        const dupId    = v => teachers.some(t => t.employeeId.toLowerCase() === v.toLowerCase())
            ? 'Employee ID already exists.' : null;

        const results = [
            this.validateField('tchName',  name,  null),
            this.validateField('tchEmail', email, dupEmail),
            this.validateField('tchId',    id,    dupId)
        ];

        // Shake animation on any invalid field
        const fieldIds = ['tchName', 'tchEmail', 'tchId'];
        results.forEach((isValid, i) => {
            if (!isValid) {
                $(`#${fieldIds[i]}`).addClass('shake');
                setTimeout(() => $(`#${fieldIds[i]}`).removeClass('shake'), 400);
            }
        });

        return results.every(Boolean);
    }

    // ---------------------------------------------------------------------------
    // Field state helpers
    // ---------------------------------------------------------------------------

    /**
     * Marks a field as invalid: adds the error CSS class and shows the error message.
     * @param {jQuery} input - The jQuery-wrapped input element.
     * @param {jQuery} msgEl - The jQuery-wrapped message element.
     * @param {string} msg   - The error text to display.
     */
    static setInvalid(input, msgEl, msg) {
        input.removeClass('field-valid').addClass('field-invalid');
        msgEl.text(msg).removeClass('field-msg-valid').addClass('field-msg-error').show();
    }

    /**
     * Marks a field as valid: adds the success CSS class and shows a checkmark message.
     * @param {jQuery} input - The jQuery-wrapped input element.
     * @param {jQuery} msgEl - The jQuery-wrapped message element.
     */
    static setValid(input, msgEl) {
        input.removeClass('field-invalid').addClass('field-valid');
        msgEl.text('✓ Looks good').removeClass('field-msg-error').addClass('field-msg-valid').show();
    }

    /**
     * Clears the validation state (error/success styling and message) for a single field.
     * @param {string} fieldId - The HTML element ID of the input to reset.
     */
    static clearField(fieldId) {
        $(`#${fieldId}`).removeClass('field-valid field-invalid');
        $(`#${fieldId}-msg`).hide().text('').removeClass('field-msg-error field-msg-valid');
    }

    /**
     * Clears the validation state for a list of fields.
     * Typically called after a form is successfully submitted.
     * @param {string[]} fields - Array of HTML element IDs to reset.
     */
    static clearAll(fields) {
        fields.forEach(id => this.clearField(id));
    }
}