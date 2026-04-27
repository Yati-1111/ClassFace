from flask import Blueprint, request, jsonify
import bcrypt
from db import get_db

professor_bp = Blueprint('professor', __name__)

# -------- REGISTER PROFESSOR --------
@professor_bp.route('/register', methods=['POST'])
def register_professor():
    data       = request.get_json()
    name       = data.get('name', '').strip()
    department = data.get('department', '').strip()
    password   = data.get('password', '').strip()

    if not name or not department or not password:
        return jsonify({'error': 'All fields required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("SELECT pid FROM professors WHERE name=%s", (name,))
        if cursor.fetchone():
            return jsonify({'error': 'Professor name already registered'}), 409

        hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        cursor.execute("""
            INSERT INTO professors (name, department, password_hash)
            VALUES (%s, %s, %s)
        """, (name, department, hashed))
        db.commit()

        return jsonify({
            'success': True,
            'pid': cursor.lastrowid,
            'name': name,
            'department': department,
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

@professor_bp.route('/subjects/<int:pid>', methods=['GET'])
def get_subjects(pid):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    # Optional filters from query params
    college_year  = request.args.get('college_year')
    semester      = request.args.get('semester')
    division      = request.args.get('division')
    academic_year = request.args.get('academic_year')

    try:
        query = """
            SELECT s.subject_id, s.name, s.code, s.semester, s.academic_year,
                   s.college_year, s.division,
                   COUNT(DISTINCT e.sid) AS student_count,
                   COUNT(DISTINCT l.lecture_id) AS lecture_count
            FROM subjects s
            LEFT JOIN enrollments e ON s.subject_id = e.subject_id
            LEFT JOIN lectures l ON s.subject_id = l.subject_id
            WHERE s.pid = %s
        """
        params = [pid]

        if college_year:
            query += " AND s.college_year = %s"
            params.append(college_year)
        if semester:
            query += " AND s.semester = %s"
            params.append(semester)
        if division:
            query += " AND s.division = %s"
            params.append(division)
        if academic_year:
            query += " AND s.academic_year = %s"
            params.append(academic_year)

        query += " GROUP BY s.subject_id, s.name, s.code, s.semester, s.academic_year, s.college_year, s.division"

        cursor.execute(query, params)
        subjects = cursor.fetchall()
        return jsonify({'success': True, 'subjects': subjects})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

@professor_bp.route('/subjects', methods=['POST'])
def create_subject():
    data          = request.get_json()
    name          = data.get('name', '').strip()
    code          = data.get('code', '').strip()
    pid           = data.get('pid')
    semester      = data.get('semester', '').strip()
    academic_year = data.get('academic_year', '').strip()
    college_year  = data.get('college_year', '').strip()
    division      = data.get('division', '').strip()

    if not name or not code or not pid:
        return jsonify({'error': 'Name, code and pid required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("SELECT subject_id FROM subjects WHERE code=%s", (code,))
        if cursor.fetchone():
            return jsonify({'error': 'Subject code already exists'}), 409

        cursor.execute("""
            INSERT INTO subjects (name, code, pid, semester, academic_year, college_year, division)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (name, code, pid, semester, academic_year, college_year, division))
        db.commit()

        return jsonify({
            'success': True,
            'subject_id': cursor.lastrowid,
            'name': name,
            'code': code,
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- START LECTURE --------
@professor_bp.route('/lecture/start', methods=['POST'])
def start_lecture():
    import uuid
    from datetime import datetime

    data       = request.get_json()
    subject_id = data.get('subject_id')
    pid        = data.get('pid')

    if not subject_id or not pid:
        return jsonify({'error': 'subject_id and pid required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            UPDATE lectures SET is_active = FALSE
            WHERE subject_id = %s AND pid = %s AND is_active = TRUE
        """, (subject_id, pid))

        now = datetime.now()
        session_token = str(uuid.uuid4())

        cursor.execute("""
            INSERT INTO lectures (subject_id, pid, date, start_time, session_token, is_active)
            VALUES (%s, %s, %s, %s, %s, TRUE)
        """, (subject_id, pid, now.date(), now.strftime('%H:%M:%S'), session_token))
        db.commit()

        lecture_id = cursor.lastrowid

        return jsonify({
            'success': True,
            'lecture_id': lecture_id,
            'session_token': session_token,
            'date': now.strftime('%d %b %Y'),
            'time': now.strftime('%H:%M'),
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- END LECTURE --------
@professor_bp.route('/lecture/end', methods=['POST'])
def end_lecture():
    data       = request.get_json()
    lecture_id = data.get('lecture_id')

    if not lecture_id:
        return jsonify({'error': 'lecture_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            UPDATE lectures SET is_active = FALSE
            WHERE lecture_id = %s
        """, (lecture_id,))
        db.commit()
        return jsonify({'success': True})

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- GET ACTIVE LECTURE FOR SUBJECT --------
@professor_bp.route('/subjects/<int:subject_id>/active-lecture', methods=['GET'])
def get_active_lecture(subject_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT lecture_id FROM lectures
            WHERE subject_id = %s AND is_active = TRUE
            ORDER BY created_at DESC LIMIT 1
        """, (subject_id,))
        result = cursor.fetchone()
        if not result:
            return jsonify({'lecture_id': None})
        return jsonify({'lecture_id': result['lecture_id']})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- DELETE ALL LECTURES --------
@professor_bp.route('/lectures/delete-all', methods=['POST'])
def delete_all_lectures():
    data = request.get_json()
    pid  = data.get('pid')

    if not pid:
        return jsonify({'error': 'pid required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            DELETE lo FROM lecture_otps lo
            JOIN lectures l ON lo.lecture_id = l.lecture_id
            WHERE l.pid = %s
        """, (pid,))

        cursor.execute("""
            DELETE a FROM attendance a
            JOIN lectures l ON a.lecture_id = l.lecture_id
            WHERE l.pid = %s
        """, (pid,))

        cursor.execute("DELETE FROM lectures WHERE pid = %s", (pid,))
        db.commit()

        return jsonify({'success': True, 'message': 'All lectures deleted'})

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- GET ENROLLABLE STUDENTS --------
@professor_bp.route('/subjects/<int:subject_id>/enroll', methods=['GET'])
def get_enrollable_students(subject_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT s.sid, s.name, s.roll_no, s.year, s.department, s.division,
                   CASE WHEN e.sid IS NOT NULL THEN TRUE ELSE FALSE END AS enrolled
            FROM students s
            LEFT JOIN enrollments e
                ON s.sid = e.sid AND e.subject_id = %s
            ORDER BY s.name
        """, (subject_id,))
        students = cursor.fetchall()
        return jsonify({'success': True, 'students': students})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- ENROLL STUDENT --------
@professor_bp.route('/enroll', methods=['POST'])
def enroll_student():
    data       = request.get_json()
    sid        = data.get('sid')
    subject_id = data.get('subject_id')

    if not sid or not subject_id:
        return jsonify({'error': 'sid and subject_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            INSERT INTO enrollments (sid, subject_id) VALUES (%s, %s)
        """, (sid, subject_id))
        db.commit()
        return jsonify({'success': True})

    except Exception as e:
        db.rollback()
        if '1062' in str(e):
            return jsonify({'error': 'Student already enrolled'}), 409
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- UNENROLL STUDENT --------
@professor_bp.route('/unenroll', methods=['POST'])
def unenroll_student():
    data       = request.get_json()
    sid        = data.get('sid')
    subject_id = data.get('subject_id')

    if not sid or not subject_id:
        return jsonify({'error': 'sid and subject_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            DELETE FROM enrollments WHERE sid=%s AND subject_id=%s
        """, (sid, subject_id))
        db.commit()
        return jsonify({'success': True})

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- BULK ENROLL BY YEAR/DEPARTMENT --------
@professor_bp.route('/enroll/bulk', methods=['POST'])
def bulk_enroll():
    data       = request.get_json()
    subject_id = data.get('subject_id')
    year       = data.get('year')
    department = data.get('department')
    division   = data.get('division')

    if not subject_id:
        return jsonify({'error': 'subject_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        query  = "SELECT sid FROM students WHERE 1=1"
        params = []

        if year:
            query += " AND year=%s"
            params.append(year)
        if department:
            query += " AND department=%s"
            params.append(department)
        if division:
            query += " AND division=%s"
            params.append(division)

        cursor.execute(query, params)
        students = cursor.fetchall()

        enrolled = 0
        skipped  = 0
        for s in students:
            try:
                cursor.execute("""
                    INSERT INTO enrollments (sid, subject_id) VALUES (%s, %s)
                """, (s['sid'], subject_id))
                enrolled += 1
            except:
                skipped += 1

        db.commit()
        return jsonify({
            'success': True,
            'enrolled': enrolled,
            'skipped': skipped,
        })

    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- LECTURE HISTORY PER SUBJECT --------
@professor_bp.route('/subjects/<int:subject_id>/lectures', methods=['GET'])
def get_lecture_history(subject_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT l.lecture_id, l.date, l.start_time, l.is_active,
                   COUNT(a.sid) AS attendance_count
            FROM lectures l
            LEFT JOIN attendance a ON l.lecture_id = a.lecture_id
            WHERE l.subject_id = %s
            GROUP BY l.lecture_id, l.date, l.start_time, l.is_active
            ORDER BY l.date DESC, l.start_time DESC
        """, (subject_id,))
        rows = cursor.fetchall()

        lectures = []
        for row in rows:
            lectures.append({
                'lecture_id': row['lecture_id'],
                'date': row['date'].strftime('%d %b %Y') if row['date'] else '',
                'start_time': str(row['start_time']),
                'is_active': row['is_active'],
                'attendance_count': row['attendance_count'],
            })

        return jsonify({'success': True, 'lectures': lectures})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- ENROLLED STUDENTS WITH ATTENDANCE % --------
@professor_bp.route('/subjects/<int:subject_id>/attendance-summary', methods=['GET'])
def attendance_summary(subject_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        # Total lectures for subject
        cursor.execute("""
            SELECT COUNT(*) AS total FROM lectures
            WHERE subject_id = %s
        """, (subject_id,))
        total_lectures = cursor.fetchone()['total']

        # Each enrolled student attendance count
        cursor.execute("""
            SELECT s.sid, s.name, s.roll_no, s.year, s.division, s.department,
                   COUNT(a.lecture_id) AS attended
            FROM enrollments e
            JOIN students s ON e.sid = s.sid
            LEFT JOIN attendance a ON s.sid = a.sid
                AND a.lecture_id IN (
                    SELECT lecture_id FROM lectures WHERE subject_id = %s
                )
            WHERE e.subject_id = %s
            GROUP BY s.sid, s.name, s.roll_no, s.year, s.division, s.department
        """, (subject_id, subject_id))
        students = cursor.fetchall()

        result = []
        for s in students:
            attended = s['attended']
            pct = round((attended / total_lectures * 100), 1) if total_lectures > 0 else 0
            result.append({
                'sid': s['sid'],
                'name': s['name'],
                'roll_no': s['roll_no'],
                'year': s['year'],
                'division': s['division'],
                'department': s['department'],
                'attended': attended,
                'total': total_lectures,
                'percentage': pct,
                'low_attendance': pct < 75 and total_lectures > 0,
            })

        return jsonify({'success': True, 'students': result, 'total_lectures': total_lectures})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()

# -------- DELETE SUBJECT --------
@professor_bp.route('/subjects/<int:subject_id>', methods=['DELETE'])
def delete_subject(subject_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("DELETE FROM subjects WHERE subject_id=%s", (subject_id,))
        db.commit()
        return jsonify({'success': True})
    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        db.close()

# -------- UNENROLL ALL FROM SUBJECT --------
@professor_bp.route('/subjects/<int:subject_id>/unenroll-all', methods=['POST'])
def unenroll_all(subject_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("DELETE FROM enrollments WHERE subject_id=%s", (subject_id,))
        db.commit()
        return jsonify({'success': True})
    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        db.close()

# -------- EDIT SUBJECT --------
@professor_bp.route('/subjects/<int:subject_id>', methods=['PUT'])
def edit_subject(subject_id):
    data          = request.get_json()
    name          = data.get('name', '').strip()
    code          = data.get('code', '').strip()
    semester      = data.get('semester', '').strip()
    academic_year = data.get('academic_year', '').strip()
    college_year  = data.get('college_year', '').strip()
    division      = data.get('division', '').strip()

    if not name or not code:
        return jsonify({'error': 'Name and code required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            UPDATE subjects SET name=%s, code=%s, semester=%s,
            academic_year=%s, college_year=%s, division=%s
            WHERE subject_id=%s
        """, (name, code, semester, academic_year, college_year, division, subject_id))
        db.commit()
        return jsonify({'success': True})
    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        db.close()

# -------- MARK ALL PRESENT --------
@professor_bp.route('/subjects/<int:subject_id>/mark-all-present', methods=['POST'])
def mark_all_present(subject_id):
    data       = request.get_json()
    lecture_id = data.get('lecture_id')

    if not lecture_id:
        return jsonify({'error': 'lecture_id required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT sid FROM enrollments WHERE subject_id=%s
        """, (subject_id,))
        students = cursor.fetchall()

        marked = 0
        for s in students:
            try:
                cursor.execute("""
                    INSERT INTO attendance (sid, lecture_id, method)
                    VALUES (%s, %s, 'face')
                """, (s['sid'], lecture_id))
                marked += 1
            except:
                pass

        db.commit()
        return jsonify({'success': True, 'marked': marked})
    except Exception as e:
        db.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        db.close()