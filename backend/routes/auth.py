from flask import Blueprint, request, jsonify
import bcrypt
from db import get_db

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    role = data.get('role')
    name = data.get('name', '').strip()
    password = data.get('password', '').strip()

    if not role or not name or not password:
        return jsonify({'error': 'All fields required'}), 400

    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        if role == 'professor':
            cursor.execute("""
                SELECT pid, name, password_hash, department
                FROM professors WHERE name = %s
            """, (name,))
            user = cursor.fetchone()

            if not user:
                return jsonify({'error': 'Professor not found'}), 404

            if not bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
                return jsonify({'error': 'Incorrect password'}), 401

            return jsonify({
                'success': True,
                'role': 'professor',
                'pid': user['pid'],
                'name': user['name'],
                'department': user['department'],
            })

        elif role == 'student':
            cursor.execute("""
                SELECT sid, name, roll_no, year, department, password_hash
                FROM students WHERE name = %s
            """, (name,))
            user = cursor.fetchone()

            if not user:
                return jsonify({'error': 'Student not found'}), 404

            if not bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
                return jsonify({'error': 'Incorrect password'}), 401

            return jsonify({
                'success': True,
                'role': 'student',
                'sid': user['sid'],
                'name': user['name'],
                'roll_no': user['roll_no'],
                'year': user['year'],
                'department': user['department'],
            })

        else:
            return jsonify({'error': 'Invalid role'}), 400

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()