# QualAnalyzer Simplified

A streamlined qualitative analysis application for managing projects and coding medical transcripts.

## Features

- **Project Management**: Create, edit, and delete research projects
- **Transcript Management**: Upload and manage PDF transcripts
- **PDF Coding**: Highlight text in PDFs and assign codes
- **Code Management**: Create project-specific codes with custom colors
- **AI-Powered Summaries**: Generate intelligent summaries of coded content
- **Export Options**: Export summaries as text or JSON
- **Real-time Updates**: Live synchronization of data changes

## Tech Stack

- React + TypeScript
- Vite
- Tailwind CSS
- Supabase (Database & Storage)
- PDF.js for PDF rendering
- OpenAI API for AI summaries (optional)

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key

Optional variables:
- `VITE_OPENAI_API_KEY`: OpenAI API key for AI summaries (if not provided, uses basic summaries)

### 3. Database Setup

Run the SQL commands from `database-schema.sql` in your Supabase SQL editor to create the required tables and policies.

### 4. Storage Setup

1. Go to your Supabase Storage settings
2. Create a bucket named `transcripts`
3. Set up the RLS policies as shown in the documentation

## Usage

### Starting the Application

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

### Coding Transcripts

1. Create or select a project
2. Upload a PDF transcript
3. Click "Code" on the transcript
4. Create codes with custom colors
5. Select text in the PDF to apply codes
6. View all coded segments in the sidebar

### AI Summaries

1. After coding a transcript, click "Generate AI Summary"
2. The AI will analyze all coded segments and generate:
   - Summary for each code based on its annotations
   - Key themes and patterns
   - Actionable insights
3. Export summaries as text or JSON

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Notes

- Codes are project-specific - each project has its own set of codes
- The AI summary feature works without an API key but provides basic analysis
- For advanced AI summaries, add your OpenAI API key to the environment variables
- All data is stored in Supabase with real-time synchronization 