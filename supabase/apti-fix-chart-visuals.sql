-- Gives the 4 older "Reading charts under time" questions a real chart or table
-- instead of describing it in words. Answers and solutions stay the same.
-- Run after the matching site update is live. Safe to re-run.
update apti_questions q
set payload = q.payload || v.patch::jsonb, updated_at = now()
from (values
  ('w6-dae927d37071', $j${"stem_md": "In which month did downloads grow by the highest percentage over the previous month?", "figure": {"kind": "bar", "title": "Monthly app downloads", "unit": "in lakh", "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun"], "series": [{"name": "Downloads", "values": [10, 14, 18, 17, 23, 28]}]}}$j$),
  ('w6-924db9fb896b', $j${"stem_md": "Which product's revenue grew the most in rupees?", "figure": {"kind": "table", "title": "A company's revenue split by product", "columns": ["Product", "Last year", "This year"], "rows": [["A", "45%", "40%"], ["B", "30%", "35%"], ["C", "25%", "25%"]], "note": "Total revenue was ₹200 crore last year and ₹250 crore this year."}}$j$),
  ('w6-d4579eace932', $j${"stem_md": "Brand Y's bar looks twice as tall as Brand X's. By how much is Y actually higher than X?", "figure": {"kind": "bar", "title": "Sales of two brands", "unit": "in thousands", "labels": ["Brand X", "Brand Y"], "series": [{"name": "Sales", "values": [95, 100]}], "axisFrom": 90, "note": "The vertical axis starts at 90, not 0."}}$j$),
  ('w6-d982006a73e8', $j${"stem_md": "By what percentage is Q4 profit above the average quarter?", "figure": {"kind": "bar", "title": "Quarterly profit", "unit": "₹ crore", "labels": ["Q1", "Q2", "Q3", "Q4"], "series": [{"name": "Profit", "values": [8, 10, 7, 12]}]}}$j$)
) as v(hash, patch)
where q.content_hash = v.hash;

-- Check: should say 4
select count(*) as chart_questions_fixed from apti_questions
where content_hash in ('w6-dae927d37071', 'w6-924db9fb896b', 'w6-d4579eace932', 'w6-d982006a73e8') and payload ? 'figure';
