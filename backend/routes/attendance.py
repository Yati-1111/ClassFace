import os
import cv2
import numpy as np
import pickle
import base64
import random
import hashlib
import csv
import io
from flask import Blueprint, request, jsonify, Response
from deepface import DeepFace
from datetime import datetime
from db import get_db

attendance_bp = Blueprint('attendance', __name__)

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

def hash_otp(otp):
    return hashlib.sha256(otp.encode()).hexdigest()

# -------- GET LECTURE BY SESSION TOKEN --------
@attendance_bp.route('/lecture/<string:session_token>', methods=['GET'])
def get_lecture(session_token):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT l.lecture_id, l.subject_id, l.date, l.start_time, l.is_active,
                   s.name AS subject_name, s.code,
                   p.name AS professor_name, p.department
            FROM lectures l
            JOIN subjects s ON l.subject_id = s.subject_id
            JOIN professors p ON l.pid = p.pid
            WHERE l.session_token = %s AND l.is_active = TRUE
        """, (session_token,))
        lecture = cursor.fetchone()

        if not lecture:
            return jsonify({'error': 'Lecture not found or not active'}), 404

        lecture['date'] = str(lecture['date'])
        lecture['start_time'] = str(lecture['start_time'])

        return jsonify({'success': True, 'lecture': lecture})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- GET LECTURE BY ID --------
@attendance_bp.route('/lecture/id/<int:lecture_id>', methods=['GET'])
def get_lecture_by_id(lecture_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT l.lecture_id, l.subject_id, l.date, l.start_time, l.is_active,
                   s.name AS subject_name, s.code,
                   p.name AS professor_name, p.department
            FROM lectures l
            JOIN subjects s ON l.subject_id = s.subject_id
            JOIN professors p ON l.pid = p.pid
            WHERE l.lecture_id = %s AND l.is_active = TRUE
        """, (lecture_id,))
        lecture = cursor.fetchone()

        if not lecture:
            return jsonify({'error': 'Lecture not found or not active'}), 404

        lecture['date'] = str(lecture['date'])
        lecture['start_time'] = str(lecture['start_time'])

        return jsonify({'success': True, 'lecture': lecture})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- MARK ATTENDANCE VIA FACE --------
@attendance_bp.route('/face', methods=['POST'])
def mark_face():
    data       = request.get_json()
    image_b64  = data.get('image')
    lecture_id = data.get('lecture_id')
    subject_id = data.get('subject_id')

    if not image_b64 or not lecture_id or not subject_id:
        return jsonify({'error': 'image, lecture_id and subject_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        # Check lecture still active
        cursor.execute("""
            SELECT is_active, date, start_time FROM lectures
            WHERE lecture_id = %s
        """, (lecture_id,))
        lecture = cursor.fetchone()
        if not lecture or not lecture['is_active']:
            return jsonify({'error': 'Lecture is no longer active'}), 403

        # Decode image
        img = base64_to_image(image_b64)
        if img is None:
            return jsonify({'error': 'Invalid image'}), 400

        # Get face encoding
        encoding = get_face_encoding(img)
        if encoding is None:
            return jsonify({'error': 'No face detected. Try again.'}), 400

        # Load enrolled students
        cursor.execute("""
            SELECT s.sid, s.name, s.roll_no, s.face_encoding
            FROM enrollments e
            JOIN students s ON e.sid = s.sid
            WHERE e.subject_id = %s AND s.face_encoding IS NOT NULL
        """, (subject_id,))
        students = cursor.fetchall()

        if not students:
            return jsonify({'error': 'No enrolled students found'}), 404

        # Find best match
        best_score   = -1
        best_student = None

        for student in students:
            known = pickle.loads(student['face_encoding'])
            score = cosine_similarity(encoding, known)
            if score > best_score:
                best_score   = score
                best_student = student

        if best_score < 0.7:
            return jsonify({
                'error': 'Face not recognized. Try again or use OTP.',
                'score': round(best_score, 4),
            }), 401

        sid     = best_student['sid']
        name    = best_student['name']
        roll_no = best_student['roll_no']

        # Check already marked
        cursor.execute("""
            SELECT * FROM attendance WHERE sid=%s AND lecture_id=%s
        """, (sid, lecture_id))
        if cursor.fetchone():
            return jsonify({'error': f'{name} already marked present'}), 409

        # Mark attendance
        cursor.execute("""
            INSERT INTO attendance (sid, lecture_id, method)
            VALUES (%s, %s, 'face')
        """, (sid, lecture_id))
        db.commit()

        return jsonify({
            'success': True,
            'name': name,
            'roll_no': roll_no,
            'method': 'face',
            'score': round(best_score, 4),
            'time': datetime.now().strftime('%H:%M'),
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- GENERATE OTP --------
@attendance_bp.route('/otp/generate', methods=['POST'])
def generate_otp():
    data       = request.get_json()
    roll_no    = data.get('roll_no', '').strip()
    lecture_id = data.get('lecture_id')

    if not roll_no or not lecture_id:
        return jsonify({'error': 'roll_no and lecture_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        # Check lecture still active
        cursor.execute("""
            SELECT is_active FROM lectures WHERE lecture_id = %s
        """, (lecture_id,))
        lecture = cursor.fetchone()
        if not lecture or not lecture['is_active']:
            return jsonify({'error': 'Lecture is no longer active'}), 403

        # Find student by roll number enrolled in this lecture's subject
        cursor.execute("""
            SELECT s.sid, s.name
            FROM students s
            JOIN enrollments e ON s.sid = e.sid
            JOIN lectures l ON e.subject_id = l.subject_id
            WHERE s.roll_no = %s AND l.lecture_id = %s
        """, (roll_no, lecture_id))
        student = cursor.fetchone()

        if not student:
            return jsonify({'error': 'Roll number not found or not enrolled'}), 404

        sid = student['sid']
        otp = str(random.randint(100000, 999999))
        otp_hashed = hash_otp(otp)

        # Delete existing OTP
        cursor.execute("""
            DELETE FROM lecture_otps WHERE sid=%s AND lecture_id=%s
        """, (sid, lecture_id))

        # Insert new OTP
        cursor.execute("""
            INSERT INTO lecture_otps (sid, lecture_id, otp_hash, expires_at)
            VALUES (%s, %s, %s, NOW() + INTERVAL 3 MINUTE)
        """, (sid, lecture_id, otp_hashed))
        db.commit()

        return jsonify({
            'success': True,
            'otp': otp,
            'name': student['name'],
            'expires_in': '3 minutes',
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- VERIFY OTP --------
@attendance_bp.route('/otp/verify', methods=['POST'])
def verify_otp():
    data       = request.get_json()
    roll_no    = data.get('roll_no', '').strip()
    otp        = data.get('otp', '').strip()
    lecture_id = data.get('lecture_id')

    if not roll_no or not otp or not lecture_id:
        return jsonify({'error': 'roll_no, otp and lecture_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("SELECT sid, name FROM students WHERE roll_no=%s", (roll_no,))
        student = cursor.fetchone()

        if not student:
            return jsonify({'error': 'Student not found'}), 404

        sid = student['sid']

        cursor.execute("""
            SELECT * FROM lecture_otps
            WHERE sid=%s AND lecture_id=%s
            AND otp_hash=%s
            AND used=FALSE
            AND expires_at > NOW()
        """, (sid, lecture_id, hash_otp(otp)))
        result = cursor.fetchone()

        if not result:
            return jsonify({'error': 'Invalid or expired OTP'}), 401

        cursor.execute("""
            UPDATE lecture_otps SET used=TRUE
            WHERE sid=%s AND lecture_id=%s
        """, (sid, lecture_id))

        # Check if already marked
        cursor.execute("""
            SELECT * FROM attendance WHERE sid=%s AND lecture_id=%s
        """, (sid, lecture_id))
        if cursor.fetchone():
            return jsonify({'error': f'{student["name"]} already marked present'}), 409

        cursor.execute("""
            INSERT INTO attendance (sid, lecture_id, method)
            VALUES (%s, %s, 'otp')
        """, (sid, lecture_id))
        db.commit()

        return jsonify({
            'success': True,
            'name': student['name'],
            'roll_no': roll_no,
            'method': 'otp',
            'time': datetime.now().strftime('%H:%M'),
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- GET ATTENDANCE RECORDS --------
@attendance_bp.route('/records/<int:pid>', methods=['GET'])
def get_records(pid):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT s.name, s.roll_no, s.year, s.department, s.division,
                   sub.name AS subject, sub.semester, sub.academic_year,
                   a.marked_at, a.method
            FROM attendance a
            JOIN students s ON a.sid = s.sid
            JOIN lectures l ON a.lecture_id = l.lecture_id
            JOIN subjects sub ON l.subject_id = sub.subject_id
            WHERE sub.pid = %s
            ORDER BY a.marked_at DESC
        """, (pid,))
        rows = cursor.fetchall()

        records = []
        for row in rows:
            marked_at = row['marked_at']
            records.append({
                'name':          row['name'],
                'roll_no':       row['roll_no'],
                'year':          row['year'],
                'department':    row['department'],
                'division':      row['division'],
                'subject':       row['subject'],
                'semester':      row['semester'] or '',
                'academic_year': row['academic_year'] or '',
                'date':          marked_at.strftime('%d %b %Y') if marked_at else '',
                'time':          marked_at.strftime('%H:%M') if marked_at else '',
                'method':        row['method'],
            })

        return jsonify({'success': True, 'records': records})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- EXPORT CSV --------
@attendance_bp.route('/export/<int:pid>', methods=['GET'])
def export_csv(pid):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        # Get all subjects for this professor
        cursor.execute("SELECT subject_id, name, code FROM subjects WHERE pid = %s", (pid,))
        subjects = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output)

        for subject in subjects:
            subject_id = subject['subject_id']

            # Total lectures
            cursor.execute("""
                SELECT COUNT(*) AS total FROM lectures WHERE subject_id = %s
            """, (subject_id,))
            total_lectures = cursor.fetchone()['total']

            # Write subject header
            writer.writerow([])
            writer.writerow([f"Subject: {subject['name']} ({subject['code']})"])
            writer.writerow([f"Total Lectures: {total_lectures}"])
            writer.writerow([
                'Name', 'Roll No', 'Year', 'Division', 'Department',
                'Attended', 'Total', 'Percentage'
            ])

            # Students with attendance
            cursor.execute("""
                SELECT s.name, s.roll_no, s.year, s.division, s.department,
                       COUNT(a.lecture_id) AS attended
                FROM enrollments e
                JOIN students s ON e.sid = s.sid
                LEFT JOIN attendance a ON s.sid = a.sid
                    AND a.lecture_id IN (
                        SELECT lecture_id FROM lectures WHERE subject_id = %s
                    )
                WHERE e.subject_id = %s
                GROUP BY s.sid, s.name, s.roll_no, s.year, s.division, s.department
                ORDER BY s.roll_no
            """, (subject_id, subject_id))
            students = cursor.fetchall()

            for s in students:
                attended = s['attended']
                pct = round((attended / total_lectures * 100), 1) if total_lectures > 0 else 0
                writer.writerow([
                    s['name'], s['roll_no'], s['year'],
                    s['division'], s['department'],
                    attended, total_lectures, f"{pct}%"
                ])

        output.seek(0)
        return Response(
            output.getvalue(),
            mimetype='text/csv',
            headers={'Content-Disposition': f'attachment; filename=attendance_all_subjects.csv'}
        )

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- STUDENT ATTENDANCE HISTORY --------
@attendance_bp.route('/student/<int:sid>', methods=['GET'])
def student_history(sid):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT sub.name AS subject, sub.code,
                   COUNT(DISTINCT l.lecture_id) AS total_lectures,
                   COUNT(DISTINCT a.lecture_id) AS attended,
                   s.year, s.department
            FROM enrollments e
            JOIN subjects sub ON e.subject_id = sub.subject_id
            JOIN students s ON e.sid = s.sid
            LEFT JOIN lectures l ON sub.subject_id = l.subject_id
            LEFT JOIN attendance a ON l.lecture_id = a.lecture_id AND a.sid = %s
            WHERE e.sid = %s
            GROUP BY sub.subject_id, sub.name, sub.code, s.year, s.department
        """, (sid, sid))
        subjects = cursor.fetchall()

        result = []
        for sub in subjects:
            total    = sub['total_lectures']
            attended = sub['attended']
            pct      = round((attended / total * 100), 1) if total > 0 else 0
            result.append({
                'subject':        sub['subject'],
                'code':           sub['code'],
                'total_lectures': total,
                'attended':       attended,
                'percentage':     pct,
                'low_attendance': pct < 75 and total > 0,
            })

        # Recent attendance
        cursor.execute("""
            SELECT sub.name AS subject, a.marked_at, a.method
            FROM attendance a
            JOIN lectures l ON a.lecture_id = l.lecture_id
            JOIN subjects sub ON l.subject_id = sub.subject_id
            WHERE a.sid = %s
            ORDER BY a.marked_at DESC
            LIMIT 20
        """, (sid,))
        recent = cursor.fetchall()

        recent_list = []
        for r in recent:
            marked_at = r['marked_at']
            recent_list.append({
                'subject': r['subject'],
                'date':    marked_at.strftime('%d %b %Y') if marked_at else '',
                'time':    marked_at.strftime('%H:%M') if marked_at else '',
                'method':  r['method'],
            })

        return jsonify({
            'success': True,
            'subjects': result,
            'recent': recent_list,
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()
# subject wise csv export 
@attendance_bp.route('/export/<int:pid>/subject/<int:subject_id>', methods=['GET'])
def export_subject_csv(pid, subject_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        # Get subject info
        cursor.execute("""
            SELECT name, code FROM subjects
            WHERE subject_id = %s AND pid = %s
        """, (subject_id, pid))
        subject = cursor.fetchone()

        if not subject:
            return jsonify({'error': 'Subject not found'}), 404

        # Get total lectures for this subject
        cursor.execute("""
            SELECT COUNT(*) AS total FROM lectures
            WHERE subject_id = %s
        """, (subject_id,))
        total_lectures = cursor.fetchone()['total']

        # Get each enrolled student with attendance count
        cursor.execute("""
            SELECT s.name, s.roll_no, s.year, s.division, s.department,
                   COUNT(a.lecture_id) AS attended
            FROM enrollments e
            JOIN students s ON e.sid = s.sid
            LEFT JOIN attendance a ON s.sid = a.sid
                AND a.lecture_id IN (
                    SELECT lecture_id FROM lectures WHERE subject_id = %s
                )
            WHERE e.subject_id = %s
            GROUP BY s.sid, s.name, s.roll_no, s.year, s.division, s.department
            ORDER BY s.roll_no
        """, (subject_id, subject_id))
        students = cursor.fetchall()

        output = io.StringIO()
        writer = csv.writer(output)

        # Header
        writer.writerow([
            'Name', 'Roll No', 'Year', 'Division', 'Department',
            'Attended', 'Total Lectures', 'Percentage'
        ])

        for s in students:
            attended = s['attended']
            pct = round((attended / total_lectures * 100), 1) if total_lectures > 0 else 0
            writer.writerow([
                s['name'], s['roll_no'], s['year'],
                s['division'], s['department'],
                attended, total_lectures, f"{pct}%"
            ])

        output.seek(0)
        filename = f"{subject['code']}_{subject['name'].replace(' ', '_')}_attendance.csv"
        return Response(
            output.getvalue(),
            mimetype='text/csv',
            headers={'Content-Disposition': f'attachment; filename={filename}'}
        )

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()