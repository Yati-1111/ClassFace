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
import random
import hashlib
from deepface import DeepFace
from datetime import datetime

# -------- DB CONNECTION --------
conn = mysql.connector.connect(
    host="localhost",
    user="tracker",
    password="tracker8588",
    database="smart_attendance"
)
cursor = conn.cursor(dictionary=True)

# -------- HELPERS --------
def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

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

def hash_otp(otp):
    return hashlib.sha256(otp.encode()).hexdigest()

# -------- LOAD ALL STUDENTS --------
def load_students():
    cursor.execute("""
        SELECT sid, name, roll_no, face_encoding
        FROM students
        WHERE face_encoding IS NOT NULL
    """)
    rows = cursor.fetchall()

    sids, names, rolls, encodings = [], [], [], []
    for row in rows:
        sids.append(row["sid"])
        names.append(row["name"])
        rolls.append(row["roll_no"])
        encodings.append(pickle.loads(row["face_encoding"]))

    print(f"Loaded {len(rows)} student(s).")
    return sids, names, rolls, encodings

# -------- OTP --------
def create_otp(sid):
    otp = str(random.randint(100000, 999999))
    print(f"OTP for testing (valid 3 min): {otp}")
    return otp, hash_otp(otp)

def verify_otp(entered_otp, stored_hash):
    return hash_otp(entered_otp) == stored_hash

# -------- FACE RECOGNITION --------
def run_face_recognition(sids, names, rolls, encodings):
    video_capture = cv2.VideoCapture(0)
    if not video_capture.isOpened():
        print("Camera error.")
        return False, None, None, None

    print("Press 's' to scan face, 'q' to skip to OTP.")

    try:
        while True:
            ret, frame = video_capture.read()
            if not ret or frame is None:
                break

            cv2.imshow("Face Recognition", frame)
            key = cv2.waitKey(1) & 0xFF

            if key == ord('q'):
                print("Skipping to OTP.")
                return False, None, None, None

            if key == ord('s'):
                print("Scanning...")
                encoding = get_face_encoding(frame)

                if encoding is None:
                    print("No face detected. Try again.")
                    continue

                best_score = -1
                best_index = -1
                for i, known in enumerate(encodings):
                    score = cosine_similarity(encoding, known)
                    if score > best_score:
                        best_score = score
                        best_index = i

                if best_score >= 0.7:
                    sid = sids[best_index]
                    name = names[best_index]
                    roll_no = rolls[best_index]
                    print(f"Recognized: {name} (score: {best_score:.2f})")

                    cv2.putText(frame, f"Present: {name}", (30, 50),
                                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
                    cv2.imshow("Face Recognition", frame)
                    cv2.waitKey(2000)
                    return True, sid, name, roll_no
                else:
                    print(f"Not recognized (score: {best_score:.2f}). Try again or press 'q'.")

    finally:
        video_capture.release()
        cv2.destroyAllWindows()
        cv2.waitKey(1)

    return False, None, None, None

# -------- OTP FALLBACK --------
def run_otp_verification(sids, names, rolls):
    print("\nOTP Verification:")
    roll_input = input("Enter Roll No: ").strip()

    if roll_input not in rolls:
        print("Roll number not found.")
        return None, None, None

    index = rolls.index(roll_input)
    sid = sids[index]
    name = names[index]

    otp, otp_hash = create_otp(sid)
    entered = input("Enter OTP: ").strip()

    if verify_otp(entered, otp_hash):
        print(f"OTP verified for {name}.")
        return sid, name, roll_input
    else:
        print("Invalid OTP.")
        return None, None, None

# -------- MAIN --------
if __name__ == "__main__":
    try:
        sids, names, rolls, encodings = load_students()
        if not sids:
            print("No students with face data found.")
            exit()

        recognized, sid, name, roll_no = run_face_recognition(sids, names, rolls, encodings)

        if recognized:
            print(f"\nResult: {name} ({roll_no}) would be marked present via face.")
            print("(Attendance DB insert skipped until lecture system is ready)")
        else:
            sid, name, roll_no = run_otp_verification(sids, names, rolls)
            if sid:
                print(f"\nResult: {name} ({roll_no}) would be marked present via OTP.")
                print("(Attendance DB insert skipped until lecture system is ready)")

    finally:
        cursor.close()
        conn.close()
        print("Session ended.")