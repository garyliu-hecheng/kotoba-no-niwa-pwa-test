# Teacher review checklist

For each lesson, record reviewer, date, source/edition, and decision. Check official syllabus alignment, Japanese register and naturalness, Chinese meaning, objective-to-question coverage, audio fallback, originality, copyright/trademark handling, and accessibility of visual notes. Publish only when every field is complete and the reviewer signs off. `reviewStatus: reviewed` is a human decision, not a generator output.

The content generator may propose draft JSON with stable IDs, translations, and source pointers. It must set `reviewStatus: needs_review` and `published: false`. A teacher edits and approves the draft, then `node content/validate.mjs` must pass. Do not copy textbook pages, official illustrations, or gated downloads into the build without a separate license.
