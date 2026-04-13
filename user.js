// =============================================================
// user.js  —  Section 3.1 User Management
//
// Contains:
//   1. User class        — OOP model with encapsulation
//   2. UserManager class — CRUD via jQuery AJAX → api/users.php
//   3. auth object       — replaces the old localStorage login/register
//                          (drop-in replacement for login.html's <script>)
//
// How to use:
//   - Add <script src="user.js"></script> to index.html (before app.js)
//   - In login.html, replace the entire <script> block with the
//     auth object and helper functions found at the bottom of this file
// =============================================================


// =============================================================
// 1. User Class  —  OOP with encapsulation
// =============================================================

class User {

    // id, name, email, role, refId, createdAt come from the database row
    constructor(id, name, email, role, refId, createdAt) {
        this._id        = id;
        this._name      = name;
        this._email     = email;
        this._role      = role;
        this._refId     = refId;
        this._createdAt = createdAt;
    }

    // --- Getters ---
    get id()        { return this._id; }
    get name()      { return this._name; }
    get email()     { return this._email; }
    get role()      { return this._role; }
    get refId()     { return this._refId; }
    get createdAt() { return this._createdAt; }

    // --- Setters (with basic validation) ---
    set name(value) {
        if (value.trim().length < 2) { alert("Name must be at least 2 characters."); return; }
        this._name = value.trim();
    }
    set email(value) {
        if (!value.includes("@")) { alert("Please enter a valid email."); return; }
        this._email = value.trim();
    }
    set role(value) {
        if (!["admin", "teacher", "student"].includes(value)) { alert("Invalid role."); return; }
        this._role = value;
    }

    // --- Helper methods ---
    getRoleLabel() {
        if (this._role == "admin")   return "Admin";
        if (this._role == "teacher") return "Teacher";
        if (this._role == "student") return "Student";
        return this._role;
    }

    getInitial() {
        return this._name.charAt(0).toUpperCase();
    }
}


// =============================================================
// 2. UserManager Class  —  handles add, edit, delete, display
// =============================================================

class UserManager {

    constructor() {
        this.users = [];   // array of User objects loaded from DB
    }

    // ---------------------------------------------------------
    // LOAD — fetch all users from MySQL via get_all action
    // ---------------------------------------------------------
    loadUsers() {
        $.ajax({
            url:    "api/users.php",
            method: "POST",
            data:   { action: "get_all" },
            success: (res) => {
                if (res.success) {
                    this.users = [];

                    // Build proper User objects from each DB row
                    for (var i = 0; i < res.data.length; i++) {
                        var row = res.data[i];
                        this.users.push(new User(
                            row.id,
                            row.name,
                            row.email,
                            row.role,
                            row.ref_id,
                            row.created_at
                        ));
                    }

                    this.renderUsers();

                } else {
                    alert("Could not load users: " + res.message);
                }
            },
            error: () => alert("Server error. Check if XAMPP is running.")
        });
    }

    // ---------------------------------------------------------
    // RENDER — build the user list cards into #userList
    // ---------------------------------------------------------
    renderUsers() {
        var container = $("#userList");
        container.empty();

        var search     = ($("#userSearch").val() || "").toLowerCase();
        var roleFilter = $("#userRoleFilter").val() || "all";

        // Filter based on search text and role dropdown
        var filtered = [];
        for (var i = 0; i < this.users.length; i++) {
            var u = this.users[i];
            var matchSearch = u.name.toLowerCase().includes(search)
                           || u.email.toLowerCase().includes(search);
            var matchRole   = (roleFilter == "all" || u.role == roleFilter);
            if (matchSearch && matchRole) filtered.push(u);
        }

        $("#userCount").text(filtered.length + " user(s)");

        if (filtered.length == 0) {
            container.append('<div class="empty-state"><div class="empty-icon">👤</div><p>No users found.</p></div>');
            return;
        }

        for (var i = 0; i < filtered.length; i++) {
            var u = filtered[i];

            // Badge color by role
            var badge = "badge-gray";
            if (u.role == "admin")   badge = "badge-red";
            if (u.role == "teacher") badge = "badge-blue";
            if (u.role == "student") badge = "badge-green";

            var refTag = u.refId ? '<span class="badge badge-gray">' + u.refId + '</span>' : "";

            container.append(
                '<div class="data-item" id="user-row-' + u.id + '">' +
                '  <div class="item-left">' +
                '    <strong>' +
                '      <span class="avatar-circle">' + u.getInitial() + '</span> ' +
                '      ' + u.name +
                '      <span class="badge ' + badge + '">' + u.getRoleLabel() + '</span> ' +
                '      ' + refTag +
                '    </strong>' +
                '    <small>' + u.email + '</small>' +
                '  </div>' +
                '  <div class="item-actions">' +
                '    <button class="btn-edit"   onclick="userManager.openEditModal(' + u.id + ')">✏️ Edit</button>' +
                '    <button class="btn-delete" onclick="userManager.deleteUser(' + u.id + ', \'' + u.name.replace(/'/g, "\\'") + '\')">🗑 Delete</button>' +
                '  </div>' +
                '</div>'
            );
        }
    }

    // ---------------------------------------------------------
    // ADD — POST to users.php with action "add"
    // ---------------------------------------------------------
    addUser() {
        var name     = $("#newUserName").val().trim();
        var email    = $("#newUserEmail").val().trim();
        var password = $("#newUserPass").val();
        var role     = $("#newUserRole").val();
        var refId    = $("#newUserRefId").val().trim();

        // Client-side validation
        if (name.length < 2)    { alert("Name must be at least 2 characters."); return; }
        if (!email.includes("@")) { alert("Enter a valid email."); return; }
        if (password.length < 6) { alert("Password must be at least 6 characters."); return; }
        if (!role)               { alert("Please select a role."); return; }

        $("#btnAddUser").prop("disabled", true).text("Saving...");

        $.ajax({
            url:    "api/users.php",
            method: "POST",
            data: {
                action:   "add",
                name:     name,
                email:    email,
                password: password,
                role:     role,
                ref_id:   refId
            },
            success: (res) => {
                if (res.success) {
                    $("#addUserModal").hide();
                    $("#newUserName, #newUserEmail, #newUserPass, #newUserRefId").val("");
                    $("#newUserRole").val("student");
                    this.loadUsers();
                    if (typeof app !== "undefined") app.logActivity("Added user <strong>" + name + "</strong>", "green");
                } else {
                    alert(res.message);
                }
            },
            error:    () => alert("Server error."),
            complete: () => $("#btnAddUser").prop("disabled", false).text("Add User")
        });
    }

    // ---------------------------------------------------------
    // OPEN EDIT MODAL — fill form with selected user's data
    // ---------------------------------------------------------
    openEditModal(userId) {
        var user = null;
        for (var i = 0; i < this.users.length; i++) {
            if (this.users[i].id == userId) { user = this.users[i]; break; }
        }
        if (!user) { alert("User not found."); return; }

        $("#editUserId").val(user.id);
        $("#editUserName").val(user.name);
        $("#editUserEmail").val(user.email);
        $("#editUserRole").val(user.role);
        $("#editUserRefId").val(user.refId || "");
        $("#editUserPass").val("");   // blank — only fill if changing password

        $("#editUserModal").fadeIn(200);
    }

    // ---------------------------------------------------------
    // SAVE EDIT — POST to users.php with action "edit"
    // ---------------------------------------------------------
    saveEdit() {
        var id       = $("#editUserId").val();
        var name     = $("#editUserName").val().trim();
        var email    = $("#editUserEmail").val().trim();
        var role     = $("#editUserRole").val();
        var refId    = $("#editUserRefId").val().trim();
        var password = $("#editUserPass").val();

        if (name.length < 2)     { alert("Name must be at least 2 characters."); return; }
        if (!email.includes("@")) { alert("Enter a valid email."); return; }

        $("#btnSaveEdit").prop("disabled", true).text("Saving...");

        $.ajax({
            url:    "api/users.php",
            method: "POST",
            data: {
                action:   "edit",
                id:       id,
                name:     name,
                email:    email,
                role:     role,
                ref_id:   refId,
                password: password
            },
            success: (res) => {
                if (res.success) {
                    $("#editUserModal").fadeOut(200);
                    this.loadUsers();

                    // If the logged-in user edited their own profile, refresh sidebar name
                    var session = JSON.parse(sessionStorage.getItem("pnc_session") || "null");
                    if (session && session.email == email) {
                        session.name = name;
                        sessionStorage.setItem("pnc_session", JSON.stringify(session));
                        if (typeof app !== "undefined") app.renderSessionUI(session);
                    }
                    if (typeof app !== "undefined") app.logActivity("Updated user <strong>" + name + "</strong>", "gold");
                } else {
                    alert(res.message);
                }
            },
            error:    () => alert("Server error."),
            complete: () => $("#btnSaveEdit").prop("disabled", false).text("Save Changes")
        });
    }

    // ---------------------------------------------------------
    // DELETE — POST to users.php with action "delete"
    // Uses jQuery fadeOut animation before removing the card
    // ---------------------------------------------------------
    deleteUser(userId, userName) {
        if (!confirm('Delete user "' + userName + '"? This cannot be undone.')) return;

        $.ajax({
            url:    "api/users.php",
            method: "POST",
            data:   { action: "delete", id: userId },
            success: (res) => {
                if (res.success) {
                    // jQuery animation — fade out the card then remove it
                    $("#user-row-" + userId).fadeOut(300, function() {
                        $(this).remove();
                    });

                    // Remove from the local array too
                    for (var i = 0; i < this.users.length; i++) {
                        if (this.users[i].id == userId) { this.users.splice(i, 1); break; }
                    }

                    if (typeof app !== "undefined") app.logActivity("Deleted user <strong>" + userName + "</strong>", "red");
                } else {
                    alert(res.message);
                }
            },
            error: () => alert("Server error.")
        });
    }
}


// =============================================================
// 3. auth object  —  login.html replacement
//
// INSTRUCTIONS FOR login.html:
//   Replace the entire <script>...</script> block at the
//   bottom of login.html with only the code below this comment.
//   (Everything from "const h = ..." to "$(document).ready...")
// =============================================================

/*

const h = (id, msg, type) => {
    $("#" + id + "-h").text(msg).removeClass("ok err").addClass(type);
    $("#" + id).removeClass("ok err").addClass(type == "ok" ? "ok" : "err");
};
const ch = (id) => {
    $("#" + id + "-h").text("").removeClass("ok err");
    $("#" + id).removeClass("ok err");
};
const showAlert = (id, msg, type) => $("#" + id).text(msg).removeClass("ok err").addClass(type).show();
const hideAlert = (id) => $("#" + id).hide();

const auth = {
    role: "admin",

    show(view) {
        $("[id^='v-']").hide();
        $("#v-" + view).show();
    },

    init() {
        // Role pill click
        $("#loginRoles .role-pill").on("click", function() {
            $("#loginRoles .role-pill").removeClass("on");
            $(this).addClass("on");
            auth.role = $(this).data("role");
        });

        // Live email check for student registration
        $("#sEmail").on("input", function() {
            var v = this.value.trim();
            if (!v || !v.includes("@")) { ch("sEmail"); return; }
            $.post("api/users.php", { action: "check_email", email: v }, function(res) {
                res.exists ? h("sEmail", "Already registered.", "err") : h("sEmail", "✓", "ok");
            }, "json");
        });

        // Live email check for teacher registration
        $("#tEmail").on("input", function() {
            var v = this.value.trim();
            if (!v || !v.includes("@")) { ch("tEmail"); return; }
            $.post("api/users.php", { action: "check_email", email: v }, function(res) {
                res.exists ? h("tEmail", "Already registered.", "err") : h("tEmail", "✓", "ok");
            }, "json");
        });

        // Enter key on login form
        $("#lEmail, #lPass").on("keydown", function(e) {
            if (e.key === "Enter") auth.login();
        });
    },

    // Login — calls users.php action: login
    login() {
        var email = $("#lEmail").val().trim().toLowerCase();
        var pass  = $("#lPass").val();
        hideAlert("loginAlert");

        if (!email || !pass) { showAlert("loginAlert", "Please fill in all fields.", "err"); return; }

        $.ajax({
            url:    "api/users.php",
            method: "POST",
            data:   { action: "login", email: email, password: pass, role: auth.role },
            success: function(res) {
                if (res.success) {
                    sessionStorage.setItem("pnc_session", JSON.stringify(res.data));
                    window.location.href = "index.html";
                } else {
                    showAlert("loginAlert", res.message, "err");
                    $("#lEmail, #lPass").addClass("shake");
                    setTimeout(function() { $("#lEmail, #lPass").removeClass("shake"); }, 350);
                }
            },
            error: function() { showAlert("loginAlert", "Server error. Is XAMPP running?", "err"); }
        });
    },

    // Register student — calls users.php action: register
    registerStudent() {
        hideAlert("stuAlert");
        var fn = $("#sFn").val().trim(), ln = $("#sLn").val().trim();
        var email = $("#sEmail").val().trim(), id = $("#sId").val().trim();
        var pass = $("#sPass").val(), pass2 = $("#sPass2").val();
        var ok = true;

        if (fn.length < 2)   { h("sFn",    "Required.", "err"); ok = false; }
        if (ln.length < 2)   { h("sLn",    "Required.", "err"); ok = false; }
        if (!email.includes("@")) { h("sEmail", "Invalid email.", "err"); ok = false; }
        if (id.length < 4)   { h("sId",    "Min 4 characters.", "err"); ok = false; }
        if (pass.length < 6) { h("sPass",  "Min 6 chars.", "err"); ok = false; }
        if (pass !== pass2)  { h("sPass2", "Passwords don't match.", "err"); ok = false; }
        if (!ok) { showAlert("stuAlert", "Please fix the errors above.", "err"); return; }

        $.ajax({
            url:    "api/users.php",
            method: "POST",
            data: {
                action:    "register",
                type:      "student",
                name:      fn + " " + ln,
                email:     email,
                password:  pass,
                studentId: id
            },
            success: function(res) {
                if (res.success) {
                    showAlert("stuAlert", "Account created! Redirecting to login...", "ok");
                    setTimeout(function() {
                        auth.show("login");
                        hideAlert("stuAlert");
                        $("#lEmail").val(email);
                        $("#loginRoles .role-pill").removeClass("on");
                        $("[data-role='student']").addClass("on");
                        auth.role = "student";
                    }, 1600);
                } else {
                    showAlert("stuAlert", res.message, "err");
                }
            },
            error: function() { showAlert("stuAlert", "Server error.", "err"); }
        });
    },

    // Register teacher — calls users.php action: register
    registerTeacher() {
        hideAlert("tchAlert");
        var fn = $("#tFn").val().trim(), ln = $("#tLn").val().trim();
        var email = $("#tEmail").val().trim(), empId = $("#tId").val().trim();
        var dept = $("#tDept").val().trim(), pass = $("#tPass").val(), pass2 = $("#tPass2").val();
        var ok = true;

        if (fn.length < 2)   { h("tFn",    "Required.", "err"); ok = false; }
        if (ln.length < 2)   { h("tLn",    "Required.", "err"); ok = false; }
        if (!email.includes("@")) { h("tEmail", "Invalid email.", "err"); ok = false; }
        if (!empId)          { h("tId",    "Required.", "err"); ok = false; }
        if (pass.length < 6) { h("tPass",  "Min 6 chars.", "err"); ok = false; }
        if (pass !== pass2)  { h("tPass2", "Passwords don't match.", "err"); ok = false; }
        if (!ok) { showAlert("tchAlert", "Please fix the errors above.", "err"); return; }

        $.ajax({
            url:    "api/users.php",
            method: "POST",
            data: {
                action:     "register",
                type:       "teacher",
                name:       fn + " " + ln,
                email:      email,
                password:   pass,
                employeeId: empId,
                department: dept
            },
            success: function(res) {
                if (res.success) {
                    showAlert("tchAlert", "Account created! Redirecting to login...", "ok");
                    setTimeout(function() {
                        auth.show("login");
                        hideAlert("tchAlert");
                        $("#lEmail").val(email);
                        $("#loginRoles .role-pill").removeClass("on");
                        $("[data-role='teacher']").addClass("on");
                        auth.role = "teacher";
                    }, 1600);
                } else {
                    showAlert("tchAlert", res.message, "err");
                }
            },
            error: function() { showAlert("tchAlert", "Server error.", "err"); }
        });
    }
};

$(document).ready(function() { auth.init(); });

*/
