# Venue work
Inspected Road, world, weather, track data and latest progress. Keep underlying garage/stand and routes, instance additional shells and architecture, no per-frame logic. Styling uses the specific architecture as a reference at reduced scale, not survey positions. No imported media.
Reference notes
- Silverstone folded roof https://populous.com/showcases/silverstone-circuit
- Bahrain eight-level tower https://api.fia.com/sites/default/files/f1_gulf_air_bahrain_grand_prix_2025_media_kit_09042025_final.pdf
- Abu Dhabi shell https://www.sbp.de/en/project/yas-hotel/
- Austin tower arches https://www.aisc.org/media/palpadme/2013v08_fast_track.pdf
- Shanghai overhead complex https://www.meet-in-shanghai.net/en/tourist-attraction/shanghai-international-circuit-525491/
- Barcelona hospitality https://www.circuitcat.com/wp-content/uploads/2024/05/hospitality-rooftop-30.04.2024-ENG-actualitzat.pdf
- Hungaroring wedge roof https://bigsee.eu/hungaroring/
- Melbourne https://www.fia.com/sites/default/files/13.07.2018_media_kit_english_version.pdf
- Miami corner spires https://media.miamidolphins.com/wp-content/uploads/2016/09/Hard-Rock-Stadium-Modernization.pdf
- Singapore wheel https://www.formula1.com/en/information/singapore-marina-baystreetcircuit.7LXNQUCHTyR5yMQPlIk7Lv
- Austria https://www.motogp.com/en/calendar/2026/event/austria/1d659e29-247a-402c-ba1e-33fa14670cbe
- Montréal https://www.newswire.ca/news-releases/inauguration-of-the-new-paddocks-at-circuit-gilles-villeneuve-832413041.html
- Imola seven storeys https://www.autodromoimola.it/en/business/the-tower/
- Monza projecting podium https://www.formula1.com/en/latest/article/5-reasons-we-love-the-italian-grand-prix-2019.6OQ9oOJQkBTgHMpPm7t35X
- Monaco balconies https://monacoterrace.com/location-majestic.php
- Spa suites https://www.spa-francorchamps.be/en/our-rooms
- Baku skyline https://www.fia.com/sites/default/files/media_kit_-_azgp_2026_0.pdf
Implemented src/career/venues.ts, no edits to world.ts. Run node --experimental-transform-types work/check-venues.mjs for 27 road layouts, output work/venues-clearance.txt. 79-602 instanced boxes + 1 1024x96 name board per circuit. Checked AABBs under 4.5 m above ground, minimum road edge clearance over 12 m. No dynamic updates. Base rooftops retained. Mugello and Zandvoort currently mainly distinguished by colours and signage. Other architecture represents venue motifs rather than measured dimensions. No browser tests or build by this agent.
Follow-up: Mugello solar roof https://www.visittuscany.com/en/attractions/mugello-circuit-scarperia/ and Zandvoort dune banks https://www.circuitzandvoort.nl/en/presentation/ added by parent. Retested clearance and in Edge.
