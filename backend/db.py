import mysql.connector

def get_db():
    return mysql.connector.connect(
        host="localhost",
        user="tracker",
        password="tracker8588",
        database="smart_attendance"
    )