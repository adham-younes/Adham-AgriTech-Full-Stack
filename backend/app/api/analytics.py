from flask import Flask, jsonify, request
from app.services.sentinel_engine import engine

app = Flask(__name__)

@app.route('/api/analytics', methods=['POST'])
def get_analytics():
    data = request.json
    coords = data.get('coords')
    
    if not coords:
        return jsonify({"error": "No coordinates provided"}), 400
        
    result = engine.analyze_field(coords)
    return jsonify(result)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
