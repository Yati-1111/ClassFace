import os
import cv2
import numpy as np
import pickle
import bcrypt
import base64
from flask import Blueprint, request, jsonify
from deepface import DeepFace
from db import get_db

student_bp = Blueprint('student', __name__)

# -------- HELPERS --------
def get_face_encoding(img_array):
    try:
        embedding = DeepFace.represent(
            img_path=img_array,
            model_name="Facenet",
            enforce_detection=True
        )
        return np.array(embedding[0]["embedding"], dtype=np.float64)
    except Exception:
        return None

def cosine_similarity(a, b):
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

def base64_to_image(base64_str):
    try:
        if ',' in base64_str:
            base64_str = base64_str.split(',')[1]
        img_bytes = base64.b64decode(base64_str)
        img_array = np.frombuffer(img_bytes, dtype=np.uint8)
        img = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
        return img
    except Exception:
        return None

def is_duplicate_face(new_encoding, threshold=0.85):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT sid, name, face_encoding
            FROM students
            WHERE face_encoding IS NOT NULL
        """)
        for row in cursor.fetchall():
            existing = pickle.loads(row['face_encoding'])
            score = cosine_similarity(new_encoding, existing)
            if score >= threshold:
                return True, row['name']
        return False, None
    finally:
        cursor.close()
        db.close()

# -------- REGISTER STUDENT --------
@student_bp.route('/register', methods=['POST'])
def register_student():
    data       = request.get_json()
    name       = data.get('name', '').strip()
    student_id = data.get('student_id', '').strip()
    roll_no    = data.get('roll_no', '').strip()
    division   = data.get('division', '').strip()
    year       = data.get('year', '').strip()
    department = data.get('department', '').strip()
    password   = data.get('password', '').strip()
    image_b64  = data.get('image')

    # Validate fields
    if not all([name, student_id, roll_no, division, year, department, password, image_b64]):
        return jsonify({'error': 'All fields including face image required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        # Check duplicate student_id
        cursor.execute("SELECT sid FROM students WHERE student_id=%s", (student_id,))
        if cursor.fetchone():
            return jsonify({'error': 'Student ID already registered'}), 409

        # Check duplicate roll_no
        cursor.execute("SELECT sid FROM students WHERE roll_no=%s", (roll_no,))
        if cursor.fetchone():
            return jsonify({'error': 'Roll number already registered'}), 409

        # Decode image
        img = base64_to_image(image_b64)
        if img is None:
            return jsonify({'error': 'Invalid image data'}), 400

        # Get face encoding
        encoding = get_face_encoding(img)
        if encoding is None:
            return jsonify({'error': 'No face detected in image. Please retake.'}), 400

        # Check duplicate face
        is_dup, dup_name = is_duplicate_face(encoding)
        if is_dup:
            return jsonify({'error': f'Face already registered as {dup_name}'}), 409

        # Hash password
        hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        encoding_bytes = pickle.dumps(encoding)

        # Insert student
        cursor.execute("""
            INSERT INTO students
            (name, student_id, roll_no, division, year, department, password_hash, face_encoding)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (name, student_id, roll_no, division, year, department, hashed, encoding_bytes))
        db.commit()

        return jsonify({
            'success': True,
            'sid': cursor.lastrowid,
            'name': name,
            'roll_no': roll_no,
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- GET ALL STUDENTS --------
@student_bp.route('/all', methods=['GET'])
def get_all_students():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT sid, name, student_id, roll_no,
                   division, year, department
            FROM students
        """)
        students = cursor.fetchall()
        return jsonify({'success': True, 'students': students})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- GET SINGLE STUDENT --------
@student_bp.route('/<int:sid>', methods=['GET'])
def get_student(sid):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT sid, name, student_id, roll_no,
                   division, year, department
            FROM students WHERE sid=%s
        """, (sid,))
        student = cursor.fetchone()

        if not student:
            return jsonify({'error': 'Student not found'}), 404

        return jsonify({'success': True, 'student': student})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()