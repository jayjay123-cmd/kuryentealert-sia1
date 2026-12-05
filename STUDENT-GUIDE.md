## My system: KuryenteAlert: Power Interruption Notices

**Developer:** Elbert Jay Dingal (BSIT-3B)

### The problem in my own words
Residents in the community rely on unorganized social media posts to check for power outages, making it difficult to know if their specific barangay is affected. Furthermore, manual outage reports pile up in unanswered chat messages without proper tracking. This system solves the problem by providing a centralized web platform where residents can check scheduled interruptions by area and easily submit outage reports.

| Branch | Goes live at | Who controls it |
|---|---|---|
| `dev` | **Staging**: `https://SUBDOMAIN-dev.aws-deployhost.online` | You. Push anytime; it updates automatically within ~10 minutes. |
| `main` | **Production**: `https://SUBDOMAIN.aws-deployhost.online` | The PM. Changes arrive by pull request and go live when the PM releases them. |

Your SUBDOMAIN, project status and deploy history: **https://aws-deployhost.online**
Your deploy log and PHP errors: the **private log link** your instructor sends you (don't share it).

### Roles
| Role | What they can do |
| --- | --- |
| Coop staff | Manage feeders, post interruptions, and update their status |
| Resident | File outage reports and view their own submitted reports |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Feeders | id, name, barangays_served, created_at |
| Interruptions | id, feeder_id, title, description, scheduled_date, status, created_at |
| Outage_reports | id, resident_id, barangay, description, status, created_at |

### Key feature
Residents choose their barangay to see current and upcoming interruptions, and reports in the same barangay are grouped under one ongoing interruption. This is checked and enforced in PHP to secure backend logic and prevent unauthorized data tampering.

### Rules (who can do what)
- Coop staff can manage feeders, post interruptions, and update their status.
- Residents can file outage reports and view only their own reports.
- Anyone can view the power interruption schedule without logging in.

## 2. First-time setup on your laptop (XAMPP)

1. Clone the repo **into XAMPP's htdocs**:
  - Windows: `C:\xampp\htdocs\`
  - Mac: `/Applications/XAMPP/xamppfiles/htdocs/`
   ```bash
   git clone [https://github.com/mit-adrian/YOUR-REPO.git](https://github.com/mit-adrian/YOUR-REPO.git)
   cd YOUR-REPO
   git checkout dev