"""Clean and validate the synthetic resume dataset with Pandas."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.ai.role_catalog import TARGET_ROLES, normalize_role
from app.ai.text_preprocess import normalize_whitespace, unique_skills

RAW = ROOT / "datasets" / "raw" / "synthetic_profiles.json"
PROCESSED = ROOT / "datasets" / "processed"
PROCESSED.mkdir(parents=True, exist_ok=True)


def load_dataset() -> pd.DataFrame:
    records = json.loads(RAW.read_text(encoding="utf-8"))
    return pd.DataFrame(records)


def clean(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    report = {
        "initial_rows": int(len(df)),
        "missing_values": df.isna().sum().to_dict(),
        "duplicate_profile_ids": int(df["profile_id"].duplicated().sum()),
    }
    df = df.drop_duplicates(subset=["profile_id"]).copy()
    text_columns = ["full_name", "target_role", "experience_level", "education", "degree", "field_of_study", "professional_summary"]
    for column in text_columns:
        df[column] = df[column].fillna("").map(lambda value: normalize_whitespace(str(value)))
    df["target_role"] = df["target_role"].map(normalize_role)
    invalid_roles = df.loc[~df["target_role"].isin(TARGET_ROLES), "profile_id"].tolist()
    df["technical_skills"] = df["technical_skills"].map(lambda skills: unique_skills(skills or []))
    df["soft_skills"] = df["soft_skills"].map(lambda skills: unique_skills(skills or []))
    df["education"] = df["education"].map(lambda value: value.replace("  ", " "))
    incomplete = df[(df["full_name"] == "") | (df["target_role"] == "") | (df["technical_skills"].map(len) == 0)]
    df = df.drop(index=incomplete.index)
    df["profile_text"] = df.apply(
        lambda row: normalize_whitespace(
            " ".join(
                [
                    row["target_role"],
                    row["professional_summary"],
                    " ".join(row["technical_skills"]),
                    row["education"],
                ]
            )
        ),
        axis=1,
    )
    report.update(
        {
            "invalid_roles": invalid_roles,
            "incomplete_removed": int(len(incomplete)),
            "final_rows": int(len(df)),
            "role_distribution": df["target_role"].value_counts().to_dict(),
            "experience_distribution": df["experience_level"].value_counts().to_dict(),
            "split_distribution": df["split"].value_counts().to_dict(),
        }
    )
    return df, report


def main() -> None:
    df = load_dataset()
    cleaned, report = clean(df)
    records = cleaned.to_dict(orient="records")
    (PROCESSED / "cleaned_profiles.json").write_text(json.dumps(records, indent=2), encoding="utf-8")
    cleaned.to_csv(PROCESSED / "cleaned_profiles.csv", index=False)
    (PROCESSED / "dataset_statistics.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    bundled = ROOT / "backend" / "datasets" / "processed"
    bundled.mkdir(parents=True, exist_ok=True)
    (bundled / "cleaned_profiles.json").write_text(json.dumps(records, indent=2), encoding="utf-8")
    print(json.dumps({"rows": report["final_rows"], "roles": len(report["role_distribution"])}, indent=2))


if __name__ == "__main__":
    main()
