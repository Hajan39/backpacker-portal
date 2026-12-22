# BackpackerBoard Job Scraper

Automated job import system that scrapes job listings from [BackpackerBoard.co.nz](https://www.backpackerboard.co.nz/work_jobs/job_listings.php) and imports them into our portal.

## Features

- 🕷️ **Web Scraping**: Uses Playwright to handle Cloudflare protection and JavaScript-rendered content
- 🔄 **Deduplication**: Automatically skips jobs that have already been imported
- 📊 **Category Detection**: Maps job listings to our category system (hospitality, agriculture, tourism, etc.)
- 💰 **Salary Parsing**: Extracts salary information in NZD with frequency detection
- 🏠 **Accommodation Detection**: Identifies jobs that include accommodation
- 🏷️ **Tag Extraction**: Generates relevant tags from job content
- 📝 **Import Tracking**: All imports are tracked in the `imported_jobs` table

## Setup

### 1. Install Dependencies

```bash
cd scripts/backpackerboard-scraper
npm install
npx playwright install chromium
```

### 2. Configure Environment Variables

Create a `.env` file in this directory with these variables:

```bash
# Supabase connection (use service role key for RLS bypass)
# Get these from Supabase Dashboard > Project Settings > API
SUPABASE_URL=https://ywxpegrotohnswhlhjyg.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# UUID of the admin user who will own imported jobs
# Get this from Supabase > Authentication > Users
IMPORT_AUTHOR_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

Or set them directly in your shell:

```bash
export SUPABASE_URL="https://ywxpegrotohnswhlhjyg.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="your_key"
export IMPORT_AUTHOR_ID="your_admin_uuid"
```

### 3. Run Database Migration

Apply the migration to create the `imported_jobs` tracking table:

```bash
# From project root
npx supabase db push
# Or manually run the migration SQL
```

## Usage

### Test Run (Dry Run)

See what would be imported without making any changes:

```bash
npm run import:test
# or
npm run import:dry
```

### Import Jobs

Import jobs into the database:

```bash
npm run import
# or with options
npx tsx import-jobs.ts --max-jobs=100
```

### Command Options

```
--dry-run       Run without making any database changes
--max-jobs=N    Maximum number of jobs to scrape (default: 50)
--help, -h      Show help message
```

## How It Works

### 1. Scraping Process

1. Opens BackpackerBoard job listings page
2. Handles Cloudflare challenge if present
3. Extracts all job URLs from the listing
4. Visits each job page and extracts:
   - Title
   - Company name
   - Location
   - Description
   - Salary information
   - Other metadata

### 2. Data Processing

Each scraped job is processed:

- **Category Detection**: Keywords in title/description map to categories
- **Duration Detection**: Extracts employment type (full-time, seasonal, etc.)
- **Salary Parsing**: Extracts amount, currency (NZD), and frequency
- **Accommodation Check**: Looks for accommodation-related keywords
- **Tag Generation**: Creates relevant tags from content

### 3. Import Process

1. Checks if job already exists (by external ID)
2. Creates job entry in `jobs` table
3. Records import in `imported_jobs` table
4. Skips duplicates automatically

## Category Mapping

Jobs are automatically categorized based on keywords:

| Keywords | Category |
|----------|----------|
| hostel, hotel, bar, restaurant, cafe | hospitality |
| farm, fruit picking, vineyard, harvest | agriculture |
| tour, guide, adventure, ski | tourism |
| retail, sales, shop | retail |
| construction, building, carpentry | construction |
| healthcare, nursing, care | healthcare |
| teaching, tutor, instructor, nanny | education |
| remote, online, freelance | remote |

## Database Schema

### imported_jobs Table

```sql
CREATE TABLE imported_jobs (
    id UUID PRIMARY KEY,
    external_id TEXT NOT NULL,        -- ID from source site
    source TEXT NOT NULL,             -- 'backpackerboard'
    job_id UUID REFERENCES jobs(id),  -- Created job (if imported)
    title TEXT NOT NULL,
    company TEXT,
    location TEXT,
    description TEXT,
    raw_data JSONB NOT NULL,          -- Full scraped data
    imported_at TIMESTAMPTZ,
    status TEXT,                      -- pending/imported/failed/skipped
    error_message TEXT
);
```

## Scheduling (Optional)

To run imports automatically, set up a cron job:

```bash
# Run daily at 3 AM
0 3 * * * cd /path/to/project/scripts/backpackerboard-scraper && npm run import >> /var/log/job-import.log 2>&1
```

Or use a service like GitHub Actions:

```yaml
name: Import Jobs
on:
  schedule:
    - cron: '0 3 * * *'
jobs:
  import:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm install
      - run: npx playwright install chromium
      - run: npm run import
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
          IMPORT_AUTHOR_ID: ${{ secrets.IMPORT_AUTHOR_ID }}
```

## Troubleshooting

### Cloudflare Blocks Requests

The scraper handles Cloudflare protection, but if issues persist:
- Increase wait times in the scraper
- Run in non-headless mode to solve challenges manually
- If the site blocks the importer, stop and ask its operator for a feed or permission

### Missing Data

If jobs are scraped with missing data:
- Check the HTML structure on BackpackerBoard (they may have changed it)
- Update selectors in `scraper.ts`

### Rate Limiting

If you get blocked:
- Increase delays between requests
- Reduce `--max-jobs` count
- Run during off-peak hours

## Files

```
scripts/backpackerboard-scraper/
├── README.md           # This file
├── package.json        # Dependencies
├── tsconfig.json       # TypeScript config
├── types.ts            # Type definitions
├── scraper.ts          # Playwright scraper
└── import-jobs.ts      # Import script
```
