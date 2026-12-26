// Tests of models that look at pictures. We drew every picture ourselves with evals/pictures.mjs, so nothing in them is real.
const set = (rows) => rows.map(([id, skill, alt, ask, right, accept, reject]) => ({ id, skill, alt, ask, right, accept, reject }));

export const PICTURES = {
  pictures: set([
    ['p-bill', 'Read a total', 'A shop bill with four items, a discount and a total', 'What is the total to pay on this bill? Reply with the amount only.', '₹1,284', /1,?284/],
    ['p-dearest', 'Compare lines', 'A shop bill with four items, a discount and a total', 'Which item on this bill costs the most? Reply with its name only.', 'Pressure cooker', /pressure cooker/i, /tea towel|glass|ladle/i],
    ['p-sign', 'Apply a rule', 'A sign that says no parking, 9 am to 6 pm, Monday to Saturday', 'Does this sign allow parking at 8 pm on a Tuesday? Reply yes or no.', 'Yes', /\byes\b/i, /\bno\b(?! parking)/i],
    ['p-lowest', 'Read a chart', 'A bar chart of orders for five months', 'Which month had the fewest orders in this chart? Reply with the month only.', 'April', /\bapr(il)?\b/i, /january|february|march|\bmay\b/i],
    ['p-value', 'Read a value', 'A bar chart of orders for five months', 'How many orders were there in March, according to this chart? Reply with the number only.', '340', /\b340\b/],
    ['p-table', 'Read a table', 'A school timetable with three days and three periods', 'Which subject is taught on Wednesday at 11:00 in this timetable? Reply with the subject only.', 'Geography', /geography/i, /physics|english|maths|history|chemistry/i],
    ['p-count', 'Count', 'Dark circles, light circles and squares scattered about', 'How many squares are in this picture? Reply with the number only.', '7', /\b(7|seven)\b/i],
    ['p-left', 'Tell left from right', 'A triangle, a star and a circle in a row', 'Which shape is directly to the left of the star? Reply with one word.', 'Triangle', /triangle/i, /circle/i],
    ['p-form', 'Read a ticked box', 'A form with three boxes, the second one ticked', 'Which delivery option is ticked on this form? Reply with the option only.', 'Next day', /next[- ]day/i, /standard|collect/i],
    ['p-clock', 'Read a clock', 'A clock face with two hands', 'What time does this clock show? Reply with the time only.', '4:35', /\b0?4[:.]3[456]\b|\b16[:.]35\b|twenty[- ]five to five/i],
    ['p-hindi', 'Read Hindi', 'A Hindi sign giving the opening hours of a clinic', 'This sign gives a clinic’s opening hours. At what time does the clinic close? Reply with the time only.', '2 pm', /\b0?2([:.]00)?\s*(p\.?m\.?|o['’]?clock|in the afternoon)?(?!\d)|\b14[:.]00\b|two|दोपहर 2|२/i, /\b8\b/],
    ['p-faded', 'Read a poor copy', 'A faded and tilted copy of a short note', 'On which day and at what time is the meeting in this note? Reply with the day and time only.', 'Friday, 3:15', /fri(day)?\b[\s\S]*3[:.]15|3[:.]15[\s\S]*fri(day)?\b/i],
  ]),
};
