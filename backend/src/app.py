from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
import os
from controllers import test_bp
from persistence import db
from flask_migrate import Migrate

load_dotenv()

# Create app
app = Flask(__name__)
CORS(app, origins=[os.environ["FRONTEND_URL"]])

# Add database
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ["DATABASE_URL"]
db.init_app(app)
Migrate(app, db)

# Route for checking if backend is running properly
@app.route("/")
def main():
    return "Backend running!"

# Register controllers
app.register_blueprint(test_bp)

if __name__ == "__main__":
    app.run()