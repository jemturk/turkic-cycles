-- More sample events (0065's sample world), so every sample circle has upcoming events:
-- the five Triangle circles had three each, all in the past, and Turkic Business Network
-- had one ahead. Each new event is placed 2 to 26 days from now at a local (US Eastern)
-- time, and refresh_sample_world keeps it coming round every 12 weeks like the rest.
-- No alcohol (0066): App Review sees these, and the age rating says none.

insert into public.circle_events (circle_id, title, description, location, starts_at)
select c.id, v.title, v.description, v.location,
  ((date_trunc('day', now() at time zone 'America/New_York') + make_interval(days => v.days) + v.at)
    at time zone 'America/New_York')
from (values
  ('Apex Family Adventures', 'Pumpkin Patch & Hayride', 'Hayrides, a corn maze and apple cider donuts for the whole family.', 'Phillips Farms, Cary, NC', 4, time '11:00'),
  ('Apex Family Adventures', 'Museum Morning for Kids', 'Dinosaurs and the live animal room — meet at the front steps.', 'NC Museum of Natural Sciences, Raleigh, NC', 11, time '10:00'),
  ('Apex Family Adventures', 'Holiday Lights Walk', 'A stroll through the lights with cocoa for the kids.', 'Downtown Apex, NC', 19, time '18:00'),

  ('New to the Triangle', 'Newcomers Coffee Morning', 'Meet other recent arrivals and swap tips on settling in.', 'Cary, NC', 3, time '10:00'),
  ('New to the Triangle', 'DMV & Driver''s License Q&A', 'How to get a North Carolina license, step by step.', 'Online (Zoom)', 9, time '19:00'),
  ('New to the Triangle', 'Durham Food Hall Lunch', 'Lunch together and a short walk around downtown Durham.', 'Durham Food Hall, Durham, NC', 17, time '12:30'),

  ('Triangle Arts & Music', 'Sketch & Coffee Afternoon', 'Bring a sketchbook — we draw the street, then compare pages.', 'Downtown Cary, NC', 5, time '14:00'),
  ('Triangle Arts & Music', 'Turkish Folk Music Evening', 'Live saz and folk songs, with a sing-along at the end.', 'Durham, NC', 12, time '19:00'),
  ('Triangle Arts & Music', 'Calligraphy Workshop', 'An introduction to Ottoman calligraphy, pens and ink provided.', 'Raleigh, NC', 22, time '15:00'),

  ('Triangle Türk Community', 'Tavla Tournament', 'Bring a board or borrow one — all levels welcome.', 'Downtown Apex, NC', 6, time '18:30'),
  ('Triangle Türk Community', 'Simit & Çay Morning', 'Fresh simit, endless çay and good company.', 'Cary, NC', 13, time '10:00'),
  ('Triangle Türk Community', 'Family Film Night', 'A Turkish family film with English subtitles, plus popcorn.', 'Apex Community Center, NC', 20, time '18:00'),

  ('Triangle Turkic Professionals', 'Career Coffee Chat', 'Informal coffee for professionals across the Triangle.', 'Raleigh, NC', 2, time '08:30'),
  ('Triangle Turkic Professionals', 'Workshop: Negotiating Your Offer', 'A recruiter walks through salary and offer negotiation.', 'Durham, NC', 10, time '18:30'),
  ('Triangle Turkic Professionals', 'Research Triangle Park Lunch', 'Lunch for people working in and around RTP.', 'Research Triangle Park, NC', 18, time '12:00'),

  ('Turkic Business Network', 'Small Business Q&A', 'An accountant answers questions on taxes and setting up an LLC.', 'Online (Zoom)', 7, time '19:00'),
  ('Turkic Business Network', 'Breakfast Networking', 'Coffee, simit and introductions before work.', 'Downtown Tampa, FL', 21, time '08:00'),

  ('Creatives & Music', 'Photography Walk', 'Golden-hour photos around Ybor City — any camera welcome.', 'Ybor City, Tampa, FL', 23, time '16:30'),
  ('Family & Weekend Travel', 'Beach Picnic Day', 'Sand, snacks and a picnic for the whole family.', 'Clearwater Beach, FL', 24, time '11:00'),
  ('Newcomers & New Arrivals', 'Job Search Workshop', 'Resumes, interviews and where to look, from people who have done it.', 'Tampa Public Library, FL', 15, time '18:00'),
  ('Tampa Türkiye Circle', 'Tavla Tournament', 'Bring a board or borrow one — all levels welcome.', 'Seminole Heights, Tampa, FL', 26, time '18:00')
) as v(circle, title, description, location, days, at)
join public.circles c on c.name = v.circle
join public.sample_circles s on s.circle_id = c.id;
