# Curio — Modern Random Learning Studio

A personal **Modern Bento Studio** web app for self-directed random learning and mastery, synced across devices via Supabase and designed for Vercel.

## Highlights
- **Category Explorer + Completely Random Mode:** Roll truly randomly across Wikipedia or lock onto 9 disciplines (*History, Biology & Nature, Philosophy, World Religions, Physics & Space, Psychology & Mind, Art & Culture, Economics & Society, Math & Tech*) with real Wikipedia hero artwork.
- **Instant Persistent Studio Navigation:** 0ms switching between **Discover / Study Studio**, **Saved Queue**, and **Mastery Archive** with daily streaks, an 8-week activity heatmap, and domain mastery bars.
- **Kinetic Transition Screens:** Custom Stitch-designed loading overlays while rolling topics, building your study studio, and crafting exams.
- **Rich Active Study Hub:**
  - **AI Study Roadmap:** 5 checkable key concepts, core vocabulary terms, and 3 guiding questions.
  - **Verified Sources & Explainers:** Wikipedia deep-dive, curated external readings, and YouTube explainers.
  - **Pre-Exam Warm-Up Flashcards:** Interactive 5-card flip deck with hints and mastery tracking.
  - **AI Study Tutor:** Perplexity-style Q&A side panel while studying (locked during exams).
  - **Synced Study Notes:** Auto-saving cloud notes synced between laptops.
- **Adaptive Mastery Exams (80% Pass Mark):** 10 conceptual multiple-choice questions, no resuming abandoned attempts, and guaranteed fresh non-repeating questions on every retake.
- **Saved Queue & Spaced-Repetition Memory Checks:** Bookmark topics for later and refresh older mastered topics with quick 3-question memory checks.
- **Light & Dark Mode:** Vibrant Bento Studio Light Mode and Obsidian Navy Dark Mode.

## Database Setup
- **New project:** Run `supabase/schema.sql` in Supabase SQL Editor.
- **Upgrading from v1:** Run `supabase/upgrade_v2.sql` in Supabase SQL Editor.
