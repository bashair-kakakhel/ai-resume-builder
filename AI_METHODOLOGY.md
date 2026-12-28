# AI Methodology

## Hybrid design

1. Dataset processing and skill normalization
2. Role frequency tables from the cleaned synthetic profiles
3. TF-IDF vectorization of profile text
4. Cosine similarity against role-matching profiles
5. Rule-based summary, bullet, grammar, missing-section, and scoring logic
6. Optional generative rewriting when an API key is configured and the user grants consent

## Factual constraints

Summaries and bullets are built only from resume fields. The engine does not add percentages, employers, awards, or skills that the user did not provide. Recommended skills require explicit confirmation.

## Tokenization

Protected terms such as `C++`, `C#`, `.NET`, `Node.js`, and `Next.js` are preserved during TF-IDF tokenization.

## Evaluation

Held-out synthetic profiles were used to compute Precision@5 and Recall@5. See `docs/testing/ai_evaluation.json`. These figures measure internal consistency on synthetic data, not hiring outcomes.
