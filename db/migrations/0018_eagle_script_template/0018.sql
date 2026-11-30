PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS eagle_resources_script_template (
  id INTEGER PRIMARY KEY CHECK(id=1),
  storage_key TEXT,
  original_filename TEXT NOT NULL DEFAULT '',
  content_type TEXT NOT NULL DEFAULT
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  variables_json TEXT NOT NULL DEFAULT '[]',
  updated_by_account_id INTEGER,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    storage_key IS NULL
    OR TRIM(storage_key)<>''
  )
);

INSERT OR IGNORE INTO eagle_resources_script_template (
  id,
  variables_json
)
VALUES (
  1,
  '[
    {"variable":"SM-Name","description":"Scoutmaster''s name"},
    {"variable":"ESC-FullName","description":"Eagle Scout Candidate''s first and last name"},
    {"variable":"ESC-Name","description":"Eagle Scout Candidate''s first name"},
    {"variable":"SPL-Name","description":"Senior Patrol Leader''s name"},
    {"variable":"Chp-Name","description":"Chaplain''s name"},
    {"variable":"Chp-Title","description":"Chaplain''s title"},
    {"variable":"MC-Name","description":"Master of Ceremonies'' name"},
    {"variable":"ES-Name","description":"Eagle Scout presenting the Eagle Pledge"},
    {"variable":"EC-Title","description":"Eagle Challenge presenter''s title"},
    {"variable":"EC-Name","description":"Eagle Challenge presenter''s name"},
    {"variable":"A-Name","description":"First parent''s name"},
    {"variable":"B-Name","description":"Second parent''s name"},
    {"variable":"PJMO","description":"Eagle Scout Project month"},
    {"variable":"PJYR","description":"Eagle Scout Project year"},
    {"variable":"SVHR","description":"Eagle Scout Project service hours"},
    {"variable":"[Project]","description":"Eagle Scout Project name"},
    {"variable":"BNFCRY","description":"Beneficiary organization''s name"},
    {"variable":"BTOWN","description":"Beneficiary organization''s town"},
    {"variable":"[Minute]","description":"Scoutmaster''s Minute"},
    {"variable":"JOINYR","description":"Year the Scout joined the troop"},
    {"variable":"EGLNUM","description":"Eagle Scout''s number in Troop 690''s Eagle Scout history"}
  ]'
);
