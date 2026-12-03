
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from backend.db import get_connection
import os

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")


@app.route("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/<path:filename>")
def frontend(filename):
    return send_from_directory(FRONTEND_DIR, filename)


@app.route("/test-db")
def test_db():
    connection = None

    try:
        connection = get_connection()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "MySQL Connected Successfully!"
        })

    except Exception as e:
        if connection:
            connection.close()

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500


@app.route("/api/plan", methods=["POST"])
def save_plan():
    data = request.get_json() or {}
    subjects = data.get("subjects", [])
    hours = data.get("hours", 0)

    if not isinstance(subjects, list) or not subjects or not isinstance(hours, (int, float)) or hours <= 0:
        return jsonify({"error": "Invalid study plan"}), 400

    connection = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM study_plans")

        cursor.execute(
            "INSERT INTO study_plans (subjects, study_hours) VALUES (%s, %s)",
            (", ".join(subjects), hours)
        )

        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({"message": "Study plan saved successfully"})

    except Exception as e:
        if connection:
            connection.rollback()
            connection.close()

        return jsonify({"error": str(e)}), 500


@app.route("/api/tasks", methods=["POST"])
def save_tasks():
    data = request.get_json() or {}
    tasks = data.get("tasks", [])

    if not isinstance(tasks, list):
        return jsonify({"error": "Invalid tasks"}), 400

    for task in tasks:
        if not isinstance(task, dict) or not isinstance(task.get("name"), str):
            return jsonify({"error": "Invalid task data"}), 400

    connection = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM study_tasks")

        if tasks:
            values = [
                (task["name"], bool(task.get("completed", False)))
                for task in tasks
            ]

            cursor.executemany(
                "INSERT INTO study_tasks (task_name, is_completed) VALUES (%s, %s)",
                values
            )

        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({"message": "Tasks synchronized successfully"})

    except Exception as e:
        if connection:
            connection.rollback()
            connection.close()

        return jsonify({"error": str(e)}), 500


@app.route("/api/progress", methods=["POST"])
def save_progress():
    data = request.get_json() or {}

    completed = data.get("completed", 0)
    total = data.get("total", 0)
    percentage = data.get("percentage", 0)

    connection = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("DELETE FROM study_progress")

        cursor.execute(
            """INSERT INTO study_progress
            (completed_tasks, total_tasks, progress_percentage)
            VALUES (%s, %s, %s)""",
            (completed, total, percentage)
        )

        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({"message": "Progress saved successfully"})

    except Exception as e:
        if connection:
            connection.rollback()
            connection.close()

        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)
