import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.ai.recommender import evaluate_precision_recall

records = json.loads((ROOT / "datasets" / "processed" / "cleaned_profiles.json").read_text(encoding="utf-8"))
result = evaluate_precision_recall(records, k=5)
out = ROOT / "docs" / "testing" / "ai_evaluation.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(result, indent=2), encoding="utf-8")
print(json.dumps(result, indent=2))
