import os
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import warnings
warnings.filterwarnings('ignore')
import logging
logging.getLogger('tensorflow').setLevel(logging.ERROR)

from flask import Flask
from flask_cors import CORS

from routes.auth import auth_bp
from routes.professor import professor_bp
from routes.student import student_bp
from routes.attendance import attendance_bp
from routes.qr import qr_bp

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000"])

app.register_blueprint(auth_bp,        url_prefix='/api/auth')
app.register_blueprint(professor_bp,   url_prefix='/api/professor')
app.register_blueprint(student_bp,     url_prefix='/api/student')
app.register_blueprint(attendance_bp,  url_prefix='/api/attendance')
app.register_blueprint(qr_bp,          url_prefix='/api/qr')

@app.route('/api/health')
def health():
    return {'status': 'ok', 'message': 'ClassFace API running'}

if __name__ == '__main__':
    app.run(debug=True, port=5000)