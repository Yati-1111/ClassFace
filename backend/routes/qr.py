import qrcode
import io
from flask import Blueprint, send_file, jsonify
from db import get_db

qr_bp = Blueprint('qr', __name__)

@qr_bp.route('/generate/<int:lecture_id>', methods=['GET'])
def generate_qr(lecture_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT l.lecture_id, l.session_token, l.date, l.start_time,
                   s.subject_id, s.name AS subject_name, s.code,
                   p.name AS professor_name
            FROM lectures l
            JOIN subjects s ON l.subject_id = s.subject_id
            JOIN professors p ON l.pid = p.pid
            WHERE l.lecture_id = %s AND l.is_active = TRUE
        """, (lecture_id,))
        lecture = cursor.fetchone()

        if not lecture:
            return jsonify({'error': 'Lecture not found or not active'}), 404

        # QR now embeds both lecture_id and subject_id for uniqueness
        subject_id = lecture['subject_id']
        qr_data = (
            f"http://localhost:3000/mark"
            f"?lecture_id={lecture_id}"
            f"&subject_id={subject_id}"
        )

        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_H,
            box_size=10,
            border=4,
        )
        qr.add_data(qr_data)
        qr.make(fit=True)

        img = qr.make_image(fill_color="black", back_color="white")

        buf = io.BytesIO()
        img.save(buf, format='PNG')
        buf.seek(0)

        return send_file(buf, mimetype='image/png')

    except Exception as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        db.close()