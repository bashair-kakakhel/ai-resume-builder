# ResumeForge AI Synthetic Dataset

## Source
All records were generated for this project by `backend/scripts/generate_dataset.py`. No real personal information is included.

## Creation methodology
A fixed random seed (`42`) produces 240 synthetic candidate profiles: 12 profiles for each of 20 target roles. Names, institutions, skills, projects, and experience are assembled from role-specific skill lists and generic organizations created for this dataset.

## License
Original synthetic data in this repository is released under **CC BY 4.0** for academic and development use with attribution to ResumeForge AI.

## Record counts
- Total records: 240
- Development split: 192
- Evaluation split: 48
- Roles: 20
- Minimum profiles per role: 12

## Data dictionary

| Field | Type | Description |
| --- | --- | --- |
| profile_id | string | Synthetic identifier such as `SYN-0001` |
| full_name | string | Fictional candidate name |
| target_role | string | One of the 20 supported roles |
| experience_level | string | student, internship, fresh-graduate, junior, or experienced |
| education | string | Combined education statement |
| degree | string | Degree name |
| field_of_study | string | Academic field |
| technical_skills | list[string] | Normalized technical skills |
| soft_skills | list[string] | Soft skills |
| projects | list[object] | Synthetic projects |
| project_descriptions | list[string] | Project text |
| internships | list[object] | Internship records |
| work_experience | list[object] | Employment records |
| certifications | list[object] | Certification records |
| achievements | list[object] | Achievement records |
| languages | list[string] | Languages |
| professional_summary | string | Factual synthetic summary |
| split | string | development or evaluation |
| synthetic | boolean | Always true |

## Cleaning procedures
`backend/scripts/preprocess_dataset.py` loads the raw JSON with Pandas, reports missing values, drops duplicate profile IDs, strips whitespace, standardizes role names, normalizes skill aliases, removes incomplete rows, and writes `datasets/processed/cleaned_profiles.json`.

## Limitations
The dataset is synthetic and internally consistent. It is useful for recommendation prototyping and academic evaluation, but it does not represent real labor-market outcomes.

## Role in AI recommendations
The cleaned profiles are loaded into `dataset_profiles`. The recommender builds role skill frequencies, TF-IDF vectors, and cosine similarity scores from this knowledge base.
