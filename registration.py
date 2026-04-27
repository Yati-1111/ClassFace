import os
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import warnings
warnings.filterwarnings('ignore')
import logging
logging.getLogger('tensorflow').setLevel(logging.ERROR)

import cv2
import numpy as np
import mysql.connector
import pickle
import bcrypt
from deepface import DeepFace

# -------- DB CONNECTION --------
db = mysql.connector.connect(
    host="localhost",
    user="tracker",
    password="tracker8588",
    database="smart_attendance"
)
cursor = db.cursor(dictionary=True)

# -------- HELPERS --------
def hash_password(password):
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

def get_face_encoding(frame):
    try:
        embedding = DeepFace.represent(
            img_path=frame,
            model_name="Facenet",
            enforce_detection=True
        )
        return np.array(embedding[0]["embedding"], dtype=np.float64)
    except Exception:
        return None

def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

def is_duplicate_face(new_encoding, threshold=0.85):
    cursor.execute("SELECT sid, name, face_encoding FROM students WHERE face_encoding IS NOT NULL")
    for row in cursor.fetchall():
        score = cosine_similarity(new_encoding, pickle.loads(row["face_encoding"]))
        print(f"Checking against {row['name']}: score {score:.4f}")
        if score >= threshold:
            print(f"Duplicate face detected — already registered as '{row['name']}'.")
            return True
    return False

# -------- REGISTER PROFESSOR --------
def register_professor():
    print("\n--- PROFESSOR REGISTRATION ---")
    name = input("Name: ").strip()
    department = input("Department: ").strip()
    password = input("Password: ").strip()

    try:
        cursor.execute("""
            INSERT INTO professors (name, department, password_hash)
            VALUES (%s, %s, %s)
        """, (name, department, hash_password(password)))
        db.commit()
        print(f"Professor registered! PID: {cursor.lastrowid}")
    except mysql.connector.Error as e:
        print(f"Error: {e}")
        db.rollback()

# -------- REGISTER STUDENT --------
def register_student():
    print("\n--- STUDENT REGISTRATION ---")
    name = input("Name: ").strip()
    student_id = input("Student ID: ").strip()
    roll_no = input("Roll No: ").strip()
    division = input("Division: ").strip()

    print("Year: 1=FE  2=SE  3=TE  4=BE")
    year_map = {'1': 'FE', '2': 'SE', '3': 'TE', '4': 'BE'}
    year = year_map.get(input("Choice: ").strip())
    if not year:
        print("Invalid year.")
        return

    print("Department: 1=COMPS  2=AIML  3=DS  4=CIVIL  5=IT  6=MECH")
    dept_map = {'1': 'COMPS', '2': 'AIML', '3': 'DS', '4': 'CIVIL', '5': 'IT', '6': 'MECH'}
    department = dept_map.get(input("Choice: ").strip())
    if not department:
        print("Invalid department.")
        return

    password = input("Password: ").strip()

    # Check student_id and roll_no duplicates
    cursor.execute("SELECT sid FROM students WHERE student_id=%s", (student_id,))
    if cursor.fetchone():
        print("Student ID already registered.")
        return

    cursor.execute("SELECT sid FROM students WHERE roll_no=%s", (roll_no,))
    if cursor.fetchone():
        print("Roll number already registered.")
        return

    # Capture face
    video_capture = cv2.VideoCapture(0)
    if not video_capture.isOpened():
        print("Camera error.")
        return

    print("Press 's' to capture face, 'q' to cancel.")
    encoding = None

    try:
        while True:
            ret, frame = video_capture.read()
            if not ret:
                break

            cv2.imshow("Register Face - Press S", frame)
            key = cv2.waitKey(1) & 0xFF

            if key == ord('q'):
                print("Cancelled.")
                return

            if key == ord('s'):
                print("Processing...")
                encoding = get_face_encoding(frame)

                if encoding is None:
                    print("No face detected. Try again.")
                    continue

                if is_duplicate_face(encoding):
                    print("Duplicate face. Blocked.")
                    return

                print("Face captured.")
                break

    finally:
        video_capture.release()
        cv2.destroyAllWindows()
        cv2.waitKey(1)

    if encoding is None:
        print("No face captured. Aborted.")
        return

    try:
        cursor.execute("""
            INSERT INTO students
            (name, student_id, roll_no, division, year, department, password_hash, face_encoding)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            name, student_id, roll_no, division,
            year, department, hash_password(password),
            pickle.dumps(encoding)
        ))
        db.commit()
        print(f"Student '{name}' registered! SID: {cursor.lastrowid}")
    except mysql.connector.Error as e:
        print(f"Error: {e}")
        db.rollback()

# -------- MAIN --------
if __name__ == "__main__":
    print("1. Register Professor")
    print("2. Register Student")
    choice = input("Choice (1/2): ").strip()

    if choice == "1":
        register_professor()
    elif choice == "2":
        register_student()
    else:
        print("Invalid choice.")

    cursor.close()
    db.close()
    print("Done.")