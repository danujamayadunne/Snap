# Snap

An AI-powered document writing assistant that helps you write better content faster. Think of it as Cursor, but for writing documents. Snap leverages Google's Gemini AI to provide intelligent writing assistance, suggestions, and improvements to your content.

## Features

- 🤖 AI-powered writing assistance
- 📝 Rich text editor with TipTap
- ✨ Smart content suggestions
- 🎨 Modern, clean interface

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Google Gemini API key

## Setup

1. Clone the repository:
```bash
git clone https://github.com/danujamayadunne/snap.git
cd snap
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Create a `.env` file in the root directory and add your Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

To get a Gemini API key:
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the key and paste it in your `.env` file

## Development

Run the development server:

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Future Improvements

### AI Enhancements
- 💬 AI Chat Interface for real-time writing assistance

## Tech Stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Google Gemini AI
- TipTap Editor
- Shadcn UI Components

## Environment Variables

The following environment variables are required:

- `GEMINI_API_KEY`: Your Google Gemini API key

## License

This project is released into the public domain under the Unlicense. This means you can do absolutely anything you want with this code - no attribution required.

### What you can do with this code:
- ✅ Use it commercially
- ✅ Modify it
- ✅ Distribute it
- ✅ Use it privately
- ✅ Sublicense it
- ✅ Remove all attribution
- ✅ Do whatever you want with it

For more information about the Unlicense, visit [unlicense.org](http://unlicense.org/)
