# KuryenteAlert: Power Interruption Notices

**Developer:** Elbert Jay Dingal (BSIT-3B) · **Users:** Coop staff, Resident  
**Final pull request deadline:** Friday, December 4

---

## Problem statement

The local electric cooperative announces scheduled power interruptions through a single social media post. Residents
can't tell whether their barangay is affected, and outage reports pile up in unanswered messages.

## General objective

To develop a notice system that shows interruptions by area and collects outage reports.

## Core modules (deliver all of them)

- Login for each role (Coop staff, Resident), with pages and API checks per role
- Feeders (with barangays served): full CRUD
- Interruptions (scheduled or unscheduled): full CRUD
- Outage reports: full CRUD
- Key feature: residents choose their barangay to see current and upcoming interruptions, and reports in the same barangay are grouped under one ongoing interruption
- Search or filter on the main list, with pagination once records pass 20

**Main CRUD resources (minimum):** Feeders, Interruptions, Outage reports  
**Key feature beyond CRUD:** Residents choose their barangay to see current and upcoming interruptions, and reports in the same barangay are grouped under one ongoing interruption

## Who can do what

Coop staff manage feeders, post interruptions and update their status. Residents file outage reports and see only
their own reports. Anyone can view the schedule without login.

---

## Requirements for every IT304 system

| Area | Requirement |
| --- | --- |
| Stack | React (Vite) frontend + PHP API in `api/` + MySQL in `database.sql`, on the IT304 template |
| Login and roles | Login with hashed passwords; every PHP endpoint checks the user's role on the server |
| CRUD | Full create, read, update, delete on at least 3 resources |
| Key feature | The feature above works and is enforced in PHP, not only in React |
| Security | Prepared statements only (`?` placeholders), no passwords in the code |
| Data | `database.sql` creates all tables and sample data, and can be imported twice. Your live site is public: sample data only |
| Design | Works on a phone and a laptop |
| Workflow | Work on `dev`; every release goes through a pull request to `main` |

## How to build it: **P**roblems **R**equire **D**ata, **A**PIs, **F**rontends, **T**ests

| Step | Do this | By |
| --- | --- | --- |
| 1. Problem | List the pain points above and what your system must guarantee | Nov 11 |
| 2. Requirements | Write your roles, resources and rules (who can do what) in your README | Nov 11 |
| 3. Database | `database.sql`: one table per resource, foreign keys, sample data | Nov 18 |
| 4. API | `api/*.php`: login, roles, CRUD, the key feature | Nov 25 |
| 5. Frontend | React pages, one per task, phone-friendly | Nov 25 |
| 6. Test and deploy | Try to break each rule, build, push to `dev`, open a pull request | Dec 4 |

## How you'll be graded (100 points)

Graded on your **live site**, released from `main`, against this file. Full rubric: ask your instructor for the IT304 Final Project Rubric.

| Criterion | Points |
| --- | --- |
| Core modules: every module above works | 25 |
| Key feature: works and is enforced in PHP | 20 |
| Login and roles: hashed passwords, roles checked in PHP | 15 |
| Database: `database.sql` with tables, foreign keys, sample data | 10 |
| Security: prepared statements, no secrets in the code | 10 |
| Design: usable on a phone and a laptop | 10 |
| Workflow: steady commits, pull request by Dec 4 | 10 |

AI tools are allowed, but you must be able to explain any part of your code during the demo.
