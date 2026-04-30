from flask import Flask, request, jsonify
from flask_cors import CORS
from humanizer import humanize_text

app = Flask(__name__)
CORS(app)

WORD_LIMIT = 2000


@app.route("/humanize", methods=["POST"])
def humanize():
    data = request.get_json()
    text = data.get("text", "").strip()

    if not text:
        return jsonify({"error": "No text provided"}), 400

    word_count = len(text.split())
    if word_count > WORD_LIMIT:
        return jsonify({
            "error": f"Text has {word_count} words — limit is {WORD_LIMIT}."
        }), 400

    try:
        result = humanize_text(text)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    return jsonify({
        "original": text,
        "versions": result
    })


if __name__ == "__main__":
    app.run(debug=True)