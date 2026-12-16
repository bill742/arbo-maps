## Arbo Maps Project Specification

## Core Idea

Year ago I worked on a project forked from the Visual Town Budget Framework (https://github.com/goinvo/Visual-Town-Budget). I've always wanted to build something similar with a modern stack. Now that I work as a solo developer I also have some new ideas to add that would benefit users and also generate income for myself.

The project allows user to upload a csv file and the app reads that data and reproduces it in various tables and charts. It allows the user to view various depths of their budgeting data from the top level down.

## Users

While the original project was designed for a town's budget, I'd like to make it flexible so that it can be applied for different circumstances

- anyone in charge of managing city, provincial/state, or country budgets
- Accountants
- Researchers and anyone wanting to visualize their data.

## Features

- Password protected page where user can upload a csv file
- csv file is converted via a Python script to json
- the data from json file populates the various tables and pie charts
- search functionality
- ability to click through data - when viewing a table, clicking on a row takes you to that element in the relevant chart, so if you clicked on a row 3 levels down, the user would see the chart drill down those three levels
- ability to download a copy of the csv
- documentation to on correct formatting of csv

## Data

- breakdown how rows in spreadsheet are broken down
- error handling if invalid data - possible to point to row/cell of problem area

## Tech Stack

- Framework Next.js 16 / React 19 / Typescript - already setup with NextStarter app
- Python for conversion script
- D3 or similar library for pie charts and tables
- Supabase provides auth and storage (if we decide to go that route) - are there other options?

## UI/UX

**General**

- Modern and looks professional
- Dark and light modes
- Clean typography, generous whitespace
- Support LTR and RTL layouts

**Responsive**

- Desktop-first but mobile usable

**Micro-interactions:**

- Smooth transitions
- Hover states on cards
- Toast notifications for actions
- Loading skeletons

## Design ideas

**Sample collection of design and color schemes ideas:**

- https://dribbble.com/bill1e57/collections/8013908-Visual-budget

## Considerations

- Ways to make csv more flexibile. The original was very paticular how data was entered and if an upload failed, it became difficult to diagnose where an incorrect value was

## Monetization

We will work on a freemium system.

Free:

- A limited number of free uploads that a user can have (3-5)
- limit on file size
- light / dark mode

Pro:

- unlimited (or at least a higher number) uploads
- larger file sizes
- a user could create an account and have a collection of saved files and charts
- a number of themes to choose from with different color schemes
- AI summaries of data
- Other potential ways to monitize?
