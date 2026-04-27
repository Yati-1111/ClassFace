# 🎓 **ClassFace – Smart Attendance System**

A modern attendance solution using **Face Recognition**, **QR verification**, and **OTP security**, built with **Flask**, **React**, **MySQL**, **DeepFace**, and **OpenCV**.

---

# 📌 **Overview**

ClassFace is a full-stack web application designed for schools and universities to manage attendance digitally using:

* **Face Recognition** (DeepFace + Facenet)
* **QR Code Scanning** (html5-qrcode)
* **OTP Verification**
* **Real-time Attendance Logging**

The system supports **Professors** and **Students**, with secure login, subject management, student registration, and attendance monitoring.

---

# 🧱 **Tech Stack**

### **Backend**

* Python 3.10
* Flask (REST API)
* Flask-CORS
* DeepFace (Facenet model)
* OpenCV
* MySQL 8.0
* bcrypt (password hashing)
* hashlib SHA-256 (OTP security)
* qrcode[pil] (QR generation)

### **Frontend**

* React 18
* Tailwind CSS
* Axios
* html5-qrcode (QR scanner)

### **Tools**

* VS Code
* Git
* MySQL Workbench

---

# 🗂 **Project Structure**

```
ClassFace/
├── backend/
│   ├── app.py              ← Main Flask server
│   ├── db.py               ← MySQL connection handler
│   └── routes/
│       ├── auth.py         ← Login logic for professors & students
│       ├── professor.py    ← Manage subjects, lectures, enrollments
│       ├── student.py      ← Student registration + face encoding
│       ├── attendance.py   ← Recognition, OTP, attendance logs
│       └── qr.py           ← QR generation for lectures
│
└── frontend/src/
    ├── App.jsx             ← App router + global auth state
    ├── api.js              ← Axios backend configuration
    ├── components/
    │   ├── Navbar.jsx      ← Top navigation bar
    │   └── Sidebar.jsx     ← Sidebar filters/menus
    └── pages/
        ├── Login.jsx
        ├── Dashboard.jsx         ← Professor dashboard
        ├── RegisterStudent.jsx   ← Face capture + registration
        ├── MarkAttendance.jsx    ← QR scan + face + OTP
        ├── ViewAttendance.jsx    ← Professor attendance overview
        ├── StudentHistory.jsx    ← Student’s personal attendance log
        └── ProfessorRegister.jsx ← Professor signup
```

---

# 🚀 **System Flow (Complete Process Explanation)**

Below is a **step-by-step flow** of how the entire system works, from login → student registration → attendance marking → viewing history.

---

# 1️⃣ **Authentication Flow**

### **Backend (`auth.py`)**

* Receives login request from React.
* Checks user credentials in MySQL.
* Validates hashed password using `bcrypt`.
* Returns:

  * user role (professor/student)
  * session token / success status

### **Frontend**

* Uses Axios (`api.js`) to send login data.
* Stores user session in `App.jsx`.
* Redirects:

  * Professors → `Dashboard.jsx`
  * Students → `StudentHistory.jsx`

---

# 2️⃣ **Professor Workflow**

## **(A) Register Professor**

Page: `ProfessorRegister.jsx`
Route Handler: `auth.py`

Flow:

1. Professor fills registration form.
2. Password is hashed using bcrypt.
3. Data stored in MySQL.
4. Redirect to login.

---

## **(B) Create Subjects and Lectures**

Page: `Dashboard.jsx`
Route Handler: `professor.py`

Flow:

1. Professor creates a subject (e.g., "Math 101").
2. Creates lecture sessions.
3. Each lecture automatically generates a **unique QR code** stored in DB via `qr.py`.

---

## **(C) View Attendance**

Page: `ViewAttendance.jsx`
Route Handler: `attendance.py`

Flow:

* Professor selects a lecture.
* Backend returns:

  * Present students
  * Absent students
  * Time logg
* Frontend displays a summary table and statistics.

---

# 3️⃣ **Student Workflow**

## **(A) Register Student (Face Encoding Process)**

Page: `RegisterStudent.jsx`
Route Handler: `student.py`

Flow:

1. Student enters details (name, ID, etc.).
2. Student captures face using webcam (React webcam API).
3. Image sent to backend via Axios.
4. Backend:

   * Reads image using OpenCV.
   * Generates face embedding using DeepFace (Facenet).
   * Saves embedding vector to MySQL.
5. Student account created successfully.

---

## **(B) Mark Attendance (QR + Face + OTP)**

Page: `MarkAttendance.jsx`
Route Handlers: `qr.py`, `attendance.py`

Flow:

### **Step 1: QR Scanning**

* Frontend uses `html5-qrcode` to scan lecture QR.
* QR contains lecture ID.

### **Step 2: Face Recognition**

1. Student takes live photo.
2. Image sent to backend.
3. Backend:

   * Detects face via OpenCV.
   * Generates embedding with DeepFace.
   * Compares with stored embedding.
4. If match succeeds → continue.
   If fails → reject attendance.

### **Step 3: OTP Verification**

1. Backend generates OTP (hashed with SHA-256).
2. Displays OTP on professor screen.
3. Student enters OTP.
4. Backend validates OTP.

### **Step 4: Attendance Logging**

If everything passes:

* Save attendance as PRESENT in MySQL.
* Timestamp is recorded.

---

## **(C) Student History Page**

Page: `StudentHistory.jsx`
Route Handler: `attendance.py`

Flow:

1. Student opens app.
2. React fetches their attendance data.
3. Display:

   * Dates
   * Lecture info
   * Attendance status (Present/Absent)

---

# 🔄 **System Architecture Overview**

```
React (Frontend)
    │
    └── Axios Requests
            │
            ▼
Flask API (Backend)
    ├── auth.py → Login / Register
    ├── professor.py → Subjects / Lectures
    ├── student.py → Face Registration
    ├── qr.py → QR Creation
    └── attendance.py → Face Match + OTP + Logs
            │
            ▼
      MySQL Database
```

---

# 💾 **Database Summary**

Your MySQL DB typically includes:

| Table      | Purpose                                   |
| ---------- | ----------------------------------------- | 
| subjects   | Course list                               |
| lectures   | Each session with QR code                 |
| students   | Student personal info                     |                    
| attendance | Daily records                             |
| otp        | Temporary OTP storage                     |

---

# ▶️ **How to Run the Project**

## **Backend**

```bash
cd backend
python app.py
```

## **Frontend**

```bash
cd frontend
npm start
```