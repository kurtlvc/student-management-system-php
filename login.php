<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Scholaris — Sign In</title>
  <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --ink:     #0f1923;
      --ink-2:   #374151;
      --ink-3:   #6b7280;
      --ink-4:   #9ca3af;
      --line:    #e5e7eb;
      --bg:      #f9fafb;
      --white:   #ffffff;
      --blue:    #2563eb;
      --blue-dk: #1d4ed8;
      --blue-lt: #eff6ff;
      --red:     #dc2626;
      --red-lt:  #fef2f2;
      --green:   #16a34a;
      --green-lt:#f0fdf4;
      --r:       8px;
      --t:       0.18s ease;
      --font:    'Sora', sans-serif;
    }

    html, body {
      height: 100%;
      font-family: var(--font);
      color: var(--ink);
      font-size: 14px;
    }

    body {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 24px 16px;
      background: linear-gradient(175deg, #0d2b6e 0%, #1a3f9e 55%, #1e4db7 100%);
    }

    /* ── CARD ── */
    .card {
      width: 100%;
      max-width: 420px;
      background: var(--white);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 36px 32px;
      animation: up 0.3s ease both;
    }

    @keyframes up {
      from { opacity: 0; transform: translateY(16px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* ── LOGO ── */
    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 28px;
    }
    .logo-mark {
      width: 34px; height: 34px;
      background: var(--ink);
      border-radius: 9px;
      display: flex; align-items: center; justify-content: center;
      font-size: 16px; color: white; font-weight: 700;
      letter-spacing: -0.5px;
      flex-shrink: 0;
    }
    .logo-text {
      font-size: 1.05rem;
      font-weight: 600;
      color: var(--ink);
      letter-spacing: -0.3px;
    }
    .logo-text span {
      font-weight: 300;
      color: var(--ink-3);
      font-size: 0.8rem;
      display: block;
      letter-spacing: 0;
    }

    /* ── HEADING ── */
    .head { margin-bottom: 22px; }
    .head h2 {
      font-size: 1.2rem;
      font-weight: 600;
      color: var(--ink);
      letter-spacing: -0.3px;
    }
    .head p {
      font-size: 0.82rem;
      color: var(--ink-3);
      margin-top: 3px;
    }

    /* ── ROLE PILLS ── */
    .role-row {
      display: flex;
      gap: 6px;
      margin-bottom: 20px;
    }
    .role-pill {
      flex: 1;
      padding: 7px 10px;
      border: 1.5px solid var(--line);
      border-radius: var(--r);
      background: var(--white);
      font-family: var(--font);
      font-size: 0.76rem;
      font-weight: 500;
      color: var(--ink-3);
      cursor: pointer;
      transition: all var(--t);
      text-align: center;
    }
    .role-pill:hover { border-color: var(--blue); color: var(--blue); }
    .role-pill.on {
      border-color: var(--blue);
      background: var(--blue-lt);
      color: var(--blue);
      font-weight: 600;
    }

    /* ── FORM ── */
    .fields { display: flex; flex-direction: column; gap: 13px; }
    .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

    .fg { display: flex; flex-direction: column; gap: 4px; }
    .fg label {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--ink-2);
      letter-spacing: 0.02em;
    }
    .fg input, .fg select {
      width: 100%;
      padding: 9px 11px;
      border: 1.5px solid var(--line);
      border-radius: var(--r);
      font-family: var(--font);
      font-size: 0.85rem;
      color: var(--ink);
      background: var(--white);
      transition: border-color var(--t), box-shadow var(--t);
      outline: none;
    }
    .fg input:focus, .fg select:focus {
      border-color: var(--blue);
      box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
    }
    .fg input.err { border-color: var(--red); }
    .fg input.ok  { border-color: #86efac; }
    .hint {
      font-size: 0.68rem;
      min-height: 12px;
      font-weight: 500;
    }
    .hint.err { color: var(--red); }
    .hint.ok  { color: var(--green); }

    /* ── ALERT ── */
    .alert {
      padding: 10px 12px;
      border-radius: var(--r);
      font-size: 0.78rem;
      font-weight: 500;
      display: none;
      margin-bottom: 14px;
      animation: up 0.2s ease;
    }
    .alert.err  { background: var(--red-lt);   color: var(--red);   }
    .alert.ok   { background: var(--green-lt);  color: var(--green); }

    /* ── BUTTON ── */
    .btn {
      width: 100%;
      padding: 10px;
      background: var(--ink);
      color: white;
      border: none;
      border-radius: var(--r);
      font-family: var(--font);
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      transition: background var(--t), transform var(--t);
      letter-spacing: 0.01em;
      margin-top: 4px;
    }
    .btn:hover { background: var(--ink-2); }
    .btn:active { transform: scale(0.98); }

    /* ── SWITCH LINK ── */
    .switch {
      margin-top: 20px;
      text-align: center;
      font-size: 0.78rem;
      color: var(--ink-3);
    }
    .switch a {
      color: var(--blue);
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
    }
    .switch a:hover { text-decoration: underline; }

    /* ── DIVIDER ── */
    .divider {
      display: flex; align-items: center; gap: 10px;
      margin: 18px 0 16px;
      font-size: 0.72rem; color: var(--ink-4);
    }
    .divider::before, .divider::after {
      content: ''; flex: 1; height: 1px; background: var(--line);
    }

    /* ── SHAKE ── */
    @keyframes shake {
      0%,100%{transform:translateX(0)} 25%{transform:translateX(-5px)} 75%{transform:translateX(5px)}
    }
    .shake { animation: shake 0.3s ease; }

    @media (max-width: 480px) {
      .card { padding: 28px 20px; }
      .row2 { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>


<div class="card" id="mainCard">

  <!-- LOGO -->
  <div class="logo">
    <div class="logo-mark">S.</div>
    <div class="logo-text">
      Scholaris
      <span>Polytechnic University of Cabuyao</span>
    </div>
  </div>

  <!-- ══ VIEW: LOGIN ══ -->
  <div id="v-login">
    <div class="head">
      <h2>Sign in</h2>
      <p>Enter your credentials to continue.</p>
    </div>

    <div class="role-row" id="loginRoles">
      <button class="role-pill on" data-role="admin">Admin</button>
      <button class="role-pill" data-role="teacher">Teacher</button>
    </div>

    <div class="alert" id="loginAlert"></div>

    <div class="fields">
      <div class="fg">
        <label>Email</label>
        <input type="email" id="lEmail" placeholder="you@email.com" autocomplete="off">
      </div>
      <div class="fg">
        <label>Password</label>
        <input type="password" id="lPass" placeholder="••••••••">
      </div>
      <button class="btn" onclick="auth.login()">Sign in</button>
    </div>

  </div>

  <!-- ══ VIEW: STUDENT REGISTRATION ══ -->
  <div id="v-reg-student" style="display:none;">
    <div class="head">
      <h2>Student registration</h2>
      <p>Create your student account.</p>
    </div>

    <div class="alert" id="stuAlert"></div>

    <div class="fields">
      <div class="row2">
        <div class="fg">
          <label>First name</label>
          <input type="text" id="sFn" placeholder="Juan" autocomplete="off">
          <span class="hint" id="sFn-h"></span>
        </div>
        <div class="fg">
          <label>Last name</label>
          <input type="text" id="sLn" placeholder="Dela Cruz" autocomplete="off">
          <span class="hint" id="sLn-h"></span>
        </div>
      </div>
      <div class="fg">
        <label>Email</label>
        <input type="email" id="sEmail" placeholder="juan@email.com" autocomplete="off">
        <span class="hint" id="sEmail-h"></span>
      </div>
      <div class="row2">
        <div class="fg">
          <label>Student ID</label>
          <input type="text" id="sId" placeholder="202400001" oninput="this.value=this.value.replace(/\D/g,'')">
          <span class="hint" id="sId-h"></span>
        </div>
        <div class="fg">
          <label>Year Level</label>
          <select id="sYear">
            <option value="">— Select —</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>
          <span class="hint" id="sYear-h"></span>
        </div>
      </div>
      <div class="row2">
        <div class="fg">
          <label>Password</label>
          <input type="password" id="sPass" placeholder="Min. 6 chars">
          <span class="hint" id="sPass-h"></span>
        </div>
        <div class="fg">
          <label>Confirm password</label>
          <input type="password" id="sPass2" placeholder="Repeat">
          <span class="hint" id="sPass2-h"></span>
        </div>
      </div>
      <button class="btn" onclick="auth.registerStudent()">Create account</button>
    </div>

    <div class="switch">Already have an account? <a onclick="auth.show('login')">Sign in</a></div>
  </div>

  <!-- ══ VIEW: TEACHER REGISTRATION ══ -->
  <div id="v-reg-teacher" style="display:none;">
    <div class="head">
      <h2>Teacher registration</h2>
      <p>Create your teacher account.</p>
    </div>

    <div class="alert" id="tchAlert"></div>

    <div class="fields">
      <div class="row2">
        <div class="fg">
          <label>First name</label>
          <input type="text" id="tFn" placeholder="Maria" autocomplete="off">
          <span class="hint" id="tFn-h"></span>
        </div>
        <div class="fg">
          <label>Last name</label>
          <input type="text" id="tLn" placeholder="Santos" autocomplete="off">
          <span class="hint" id="tLn-h"></span>
        </div>
      </div>
      <div class="fg">
        <label>Email</label>
        <input type="email" id="tEmail" placeholder="msantos@pnc.edu.ph" autocomplete="off">
        <span class="hint" id="tEmail-h"></span>
      </div>
      <div class="row2">
        <div class="fg">
          <label>Employee ID</label>
          <input type="text" id="tId" placeholder="EMP-001" autocomplete="off">
          <span class="hint" id="tId-h"></span>
        </div>
      <div class="fg">
          <label>Department</label>
          <select id="tDept">
            <option value="">— Select —</option>
            <optgroup label="CCS">
              <option value="CCS - Information Technology">CCS · IT</option>
              <option value="CCS - Computer Science">CCS · CS</option>
            </optgroup>
            <optgroup label="COE">
              <option value="COE - Industrial Engineering">COE · IE</option>
              <option value="COE - Computer Engineering">COE · CPE</option>
              <option value="COE - Electronics Engineering">COE · ECE</option>
            </optgroup>
            <optgroup label="COED">
              <option value="COED - Elementary Education">COED · BEED</option>
              <option value="COED - Secondary Education">COED · BSED</option>
            </optgroup>
            <optgroup label="CBAA">
              <option value="CBAA - Accountancy">CBAA · BSA</option>
              <option value="CBAA - Business Administration">CBAA · BSBA</option>
            </optgroup>
            <optgroup label="CHAS">
              <option value="CHAS - Nursing">CHAS · Nursing</option>
            </optgroup>
            <optgroup label="CAS">
              <option value="CAS - Psychology">CAS · Psychology</option>
            </optgroup>
          </select>
        </div>
      </div>
      <div class="row2">
        <div class="fg">
          <label>Password</label>
          <input type="password" id="tPass" placeholder="Min. 6 chars">
          <span class="hint" id="tPass-h"></span>
        </div>
        <div class="fg">
          <label>Confirm password</label>
          <input type="password" id="tPass2" placeholder="Repeat">
          <span class="hint" id="tPass2-h"></span>
        </div>
      </div>
      <button class="btn" onclick="auth.registerTeacher()">Create account</button>
    </div>

    <div class="switch">Already have an account? <a onclick="auth.show('login')">Sign in</a></div>
  </div>

</div>

<script>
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
            $.post("./user_management/users.php", { action: "check_email", email: v }, function(res) {
                res.exists ? h("sEmail", "Already registered.", "err") : h("sEmail", "✓", "ok");
            }, "json");
        });

        // Live email check for teacher registration
        $("#tEmail").on("input", function() {
            var v = this.value.trim();
            if (!v || !v.includes("@")) { ch("tEmail"); return; }
            $.post("./user_management/users.php", { action: "check_email", email: v }, function(res) {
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
            url:    "./user_management/users.php",
            method: "POST",
            data:   { action: "login", email: email, password: pass, role: auth.role },
            success: function(res) {
                if (res.success) {
                    sessionStorage.setItem("pnc_session", JSON.stringify(res.data));
                    window.location.href = "index.php";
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
            url:    "./user_management/users.php",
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
            url:    "./user_management/users.php",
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
</script>
</body>
</html>
