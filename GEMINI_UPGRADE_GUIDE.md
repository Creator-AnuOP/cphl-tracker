# CPHL Tracker v2 — Gemini Upgrade & Maintenance Guide

This app (`com.anurag.cphltracker`) is architected to be **100% Gemini-Upgradeable** at two levels:

## Level 1: Zero-Rebuild Live Content Updates (via Google Sheets)
You **never** need to rebuild the APK when:
- A professor skips a unit or adds a new class reading
- You want to add **Semester-III** or **Semester-IV**
- You want to update exam dates, target dates, or professor scope

**How:** Just tell Gemini what changed (or upload the next semester's PDF). Gemini updates the 5 relational tabs inside `JNU MA Philosophy — Master Tracker` (`1589kBzismUDYK-pDPDOSYH39_F81QzVoL4Mp5i1bEO4`):
1. `CPHL_Courses` (`course_id`, `semester`, `paper_code`, `paper_name`, `credits`, `professor`, `exam_date`, `status`, `active`, `overview`)
2. `CPHL_Parts` (`part_id`, `semester`, `paper_code`, `part_order`, `part_title`, `part_intro`, `has_explicit_part`, `active`)
3. `CPHL_Units` (`unit_id`, `part_id`, `semester`, `paper_code`, `unit_order`, `unit_title`, `unit_intro`, `professor_scope`, `unit_done`, `unit_revisions`, `target_date`, `revision_history`, `last_revised`, `active`)
4. `CPHL_Topics` (`topic_id`, `unit_id`, `semester`, `paper_code`, `topic_code`, `topic_title`, `notes`, `topic_done`, `topic_revisions`, `target_date`, `revision_history`, `last_revised`, `active`)
5. `CPHL_Readings` (`reading_id`, `topic_id`, `unit_id`, `semester`, `paper_code`, `syllabus_num`, `reading_title`, `section_pages`, `tier`, `skip_reason`, `read_done`, `reading_revisions`, `target_date`, `revision_history`, `last_revised`, `active`)

Then tap **Sync ↻** inside the app — every change loads live immediately!

## Level 2: UI / Feature Upgrades (v2 -> v3 via GitHub Actions)
- **Web App UI:** `app/src/main/assets/www/index.html` (single self-contained HTML/CSS/JS file; validate JS with `node --check`)
- **Apps Script Backend:** `apps_script/Code.gs`
- **Android Wrapper:** `app/src/main/java/com/anurag/cphltracker/MainActivity.kt` & `SyncWorker.kt`
- **Proven Zero-Error Gradle Config:** `AGP 8.5.2`, `Kotlin 1.9.24`, `Gradle 8.7`, `compileSdk 34`, `targetSdk 34`, `minSdk 26`, `JDK 17 Temurin`.
- Push to `main` on GitHub (`Creator-AnuOP`) → Actions automatically builds `CPHL-Tracker-v2-APK`.
