import { ImageResponse } from 'next/og';

export const alt =
  'Task Manager: projects, deadlines and AI that breaks a task into subtasks';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 96px',
        background: '#0b0c10',
        color: '#e8eaf0',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <svg width="120" height="120" viewBox="0 0 32 32">
          <rect width="32" height="32" rx="7" fill="#5b5fe8" />
          <path
            d="M9 16.5l4.5 4.5L23 11.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div style={{ fontSize: 88, fontWeight: 700 }}>Task Manager</div>
      </div>
      <div
        style={{
          marginTop: 48,
          fontSize: 40,
          lineHeight: 1.35,
          color: '#a1a8b8',
          maxWidth: 960,
        }}
      >
        Projects and tasks with deadlines, an overview of what is overdue, and
        AI that breaks a task into subtasks.
      </div>
      <div style={{ marginTop: 56, fontSize: 32, color: '#a9acff' }}>
        tasks.horokhov.dev
      </div>
    </div>,
    size,
  );
}
