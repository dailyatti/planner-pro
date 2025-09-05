# Planner Pro

A professional, comprehensive planning application with cloud synchronization built with React, TypeScript, and Supabase.

## Features

### 📅 Multi-View Planning
- **Hourly View**: Detailed hour-by-hour planning
- **Daily View**: Day-focused task management
- **Weekly View**: Week overview with task distribution
- **Monthly View**: Month calendar with plan visualization
- **Yearly View**: Annual goal tracking and overview

### 📝 Content Management
- **Notes**: Rich text notes with tagging and linking
- **Goals**: SMART goal tracking with progress monitoring
- **Drawing**: Digital whiteboard for visual planning
- **Budget**: Subscription and expense tracking

### 🔒 Authentication & Sync
- **Supabase Authentication**: Secure user management
- **Cloud Synchronization**: Real-time data sync across devices
- **Offline Mode**: Local storage fallback when offline
- **Data Export/Import**: JSON-based backup and restore

### 🎨 User Experience
- **Dark/Light Theme**: Automatic theme switching
- **Responsive Design**: Mobile-first responsive layout
- **Internationalization**: Multi-language support
- **Real-time Updates**: Live data synchronization

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Real-time)
- **Build Tool**: Vite
- **Icons**: Lucide React
- **Styling**: Tailwind CSS with custom components
- **Date Handling**: date-fns

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/dailyatti/planner-pro.git
cd planner-pro
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Create .env file
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Run the development server:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
```

## Database Schema

The application uses Supabase with the following main tables:

### `profiles`
- User profile information
- Timezone and preferences
- Avatar and display settings

### `user_data`
- JSON-based flexible data storage
- Versioned data with conflict resolution
- RLS (Row Level Security) enabled

### Data Types
- `notes`: Note entries with tags and links
- `goals`: Goal tracking with progress
- `plans`: Scheduled tasks and activities
- `drawings`: Canvas drawing data
- `subscriptions`: Recurring payment tracking
- `transactions`: Financial transaction records
- `budget_settings`: Budget configuration

## Deployment

### Netlify (Recommended)
1. Connect your GitHub repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `dist`
4. Add environment variables in Netlify dashboard
5. Enable automatic deployments

### Vercel
1. Import project from GitHub
2. Set framework preset to Vite
3. Add environment variables
4. Deploy automatically

### Manual Deployment
1. Build the project: `npm run build`
2. Upload `dist` folder to your web server
3. Configure redirects for SPA routing

## Environment Variables

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Project Structure

```
src/
├── components/           # React components
│   ├── auth/            # Authentication components
│   ├── common/          # Shared components
│   └── views/           # Main view components
├── contexts/            # React contexts
├── hooks/               # Custom hooks
├── lib/                 # Third-party integrations
├── styles/              # Global styles
├── types/               # TypeScript type definitions
└── utils/               # Utility functions

supabase/
├── migrations/          # Database migrations
└── schema.sql          # Database schema
```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions:
- Create an issue on GitHub
- Contact: [your-email@example.com]

## Roadmap

- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Team collaboration features
- [ ] Calendar integrations
- [ ] AI-powered suggestions
- [ ] Advanced export formats

---

Built with ❤️ by [dailyatti](https://github.com/dailyatti)