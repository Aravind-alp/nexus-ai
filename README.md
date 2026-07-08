# Nexus AI

An AI-powered Data Analytics & Automation Platform that enables users to upload datasets, analyze data using natural language, create interactive visualizations, automate workflows, and generate professional reports.

## Features

- Dataset Management
  - Upload CSV and Excel datasets
  - Automatic schema detection
  - Data profiling and metadata generation

- AI Query Agent
  - Natural language data analysis
  - AI-generated insights
  - Dynamic chart creation
  - Data filtering and aggregation

- Visual Analytics
  - Interactive charts
  - Multiple chart types
  - Aggregation methods
  - Correlation analysis
  - Missing value detection
  - Outlier detection

- Automation Center
  - Create reusable automation workflows
  - Execute analysis pipelines
  - Download automation outputs

- Report Center
  - Executive reports
  - Data quality reports
  - AI-generated insights
  - PDF and Excel export

## Technology Stack

### Frontend
- React
- TypeScript
- Tailwind CSS
- Recharts

### Backend
- Express.js
- Node.js

### AI
- Google Gemini API

### Data Storage
- JSON-based storage (Current Version)

## Installation

```bash
npm install
```

Create a `.env` file:

```env
GEMINI_API_KEY=YOUR_API_KEY
```

Run the application:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Run production:

```bash
npm start
```

## Project Structure

```
src/
backend/
assets/
data-store.json
metadata.json
server.ts
```

## Current Version

Nexus AI v1.0

Developed by Aravind Raj.
