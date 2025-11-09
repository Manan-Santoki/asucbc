// Google Calendar API integration for ASU CBC Calendar System

import { 
  GoogleCalendarEventsResponse, 
  GoogleCalendarListResponse, 
  CalendarEvent, 
  CalendarMetadata 
} from '@/types/calendar';

// Environment variables for Google Calendar API
const GOOGLE_CALENDAR_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY;
const GOOGLE_CALENDAR_ID = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_ID || 'asu.edu_primary';
const GOOGLE_API_BASE_URL = 'https://www.googleapis.com/calendar/v3';

/**
 * Convert Google Calendar event to our CalendarEvent format
 */
function convertGoogleEventToCalendarEvent(googleEvent: any): CalendarEvent {
  return {
    id: googleEvent.id,
    summary: googleEvent.summary || 'No Title',
    description: googleEvent.description,
    start: {
      dateTime: googleEvent.start.dateTime,
      date: googleEvent.start.date,
      timeZone: googleEvent.start.timeZone,
    },
    end: {
      dateTime: googleEvent.end.dateTime,
      date: googleEvent.end.date,
      timeZone: googleEvent.end.timeZone,
    },
    location: googleEvent.location,
    status: googleEvent.status,
    htmlLink: googleEvent.htmlLink,
    created: googleEvent.created,
    updated: googleEvent.updated,
  };
}

/**
 * Convert Google Calendar metadata to our CalendarMetadata format
 */
function convertGoogleCalendarToMetadata(googleCalendar: any): CalendarMetadata {
  // Check if we have sufficient permissions to read event details
  const canReadEvents = ['reader', 'writer', 'owner'].includes(googleCalendar.accessRole);
  
  return {
    id: googleCalendar.id,
    summary: googleCalendar.summary,
    description: googleCalendar.description,
    location: googleCalendar.location,
    timeZone: googleCalendar.timeZone,
    canReadEvents,
  };
}

/**
 * Fetch events from Google Calendar API
 */
export async function fetchCalendarEvents(
  calendarId: string = GOOGLE_CALENDAR_ID,
  timeMin?: string,
  timeMax?: string,
  maxResults: number = 250
): Promise<CalendarEvent[]> {
  console.log('🔍 fetchCalendarEvents called with:', {
    calendarId,
    timeMin,
    timeMax,
    maxResults,
    hasApiKey: !!GOOGLE_CALENDAR_API_KEY
  });

  if (!GOOGLE_CALENDAR_API_KEY) {
    console.warn('❌ Google Calendar API key not configured');
    return [];
  }

  try {
    const params = new URLSearchParams({
      key: GOOGLE_CALENDAR_API_KEY,
      maxResults: maxResults.toString(),
      singleEvents: 'true',
      orderBy: 'startTime',
    });

    if (timeMin) {
      params.append('timeMin', timeMin);
    }
    if (timeMax) {
      params.append('timeMax', timeMax);
    }

    const url = `${GOOGLE_API_BASE_URL}/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`;
    console.log('🌐 Making API request to:', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    console.log('📡 API Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ API Error response:', errorText);
      throw new Error(`Google Calendar API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data: GoogleCalendarEventsResponse = await response.json();
    console.log('📅 API Response data:', data);
    console.log('📅 Number of events found:', data.items?.length || 0);
    
    return data.items?.map(convertGoogleEventToCalendarEvent) || [];
  } catch (error) {
    console.error('❌ Error fetching calendar events:', error);
    return [];
  }
}

/**
 * Fetch calendar metadata
 */
export async function fetchCalendarMetadata(
  calendarId: string = GOOGLE_CALENDAR_ID
): Promise<CalendarMetadata | null> {
  console.log('🔍 fetchCalendarMetadata called with calendarId:', calendarId);
  
  if (!GOOGLE_CALENDAR_API_KEY) {
    console.warn('❌ Google Calendar API key not configured');
    return null;
  }

  try {
    const params = new URLSearchParams({
      key: GOOGLE_CALENDAR_API_KEY,
    });

    const url = `${GOOGLE_API_BASE_URL}/calendars/${encodeURIComponent(calendarId)}?${params.toString()}`;
    console.log('🌐 Making metadata request to:', url);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    console.log('📡 Metadata API Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Metadata API Error response:', errorText);
      throw new Error(`Google Calendar API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('📋 Raw metadata response:', data);
    const converted = convertGoogleCalendarToMetadata(data);
    console.log('📋 Converted metadata:', converted);
    return converted;
  } catch (error) {
    console.error('❌ Error fetching calendar metadata:', error);
    return null;
  }
}

/**
 * Fetch list of available calendars
 */
export async function fetchCalendarList(): Promise<CalendarMetadata[]> {
  if (!GOOGLE_CALENDAR_API_KEY) {
    console.warn('Google Calendar API key not configured');
    return [];
  }

  try {
    const params = new URLSearchParams({
      key: GOOGLE_CALENDAR_API_KEY,
    });

    const url = `${GOOGLE_API_BASE_URL}/users/me/calendarList?${params.toString()}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Google Calendar API error: ${response.status} ${response.statusText}`);
    }

    const data: GoogleCalendarListResponse = await response.json();
    
    return data.items?.map(convertGoogleCalendarToMetadata) || [];
  } catch (error) {
    console.error('Error fetching calendar list:', error);
    return [];
  }
}

/**
 * Get events for a specific month
 */
export async function getEventsForMonth(
  year: number,
  month: number,
  calendarId: string = GOOGLE_CALENDAR_ID
): Promise<CalendarEvent[]> {
  // TEMPORARY: Return mock data for testing
  const USE_MOCK_DATA = true; // Set to false to use real API

  if (USE_MOCK_DATA) {
    console.log('📅 Using MOCK data for testing');
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    // Create mock events for the current month
    const mockEvents: CalendarEvent[] = [
      // Past event
      {
        id: 'mock-1',
        summary: 'Past Workshop: Web Development',
        description: 'Introduction to web development with React',
        start: {
          dateTime: new Date(currentYear, currentMonth, 5, 14, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        end: {
          dateTime: new Date(currentYear, currentMonth, 5, 16, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        location: 'Engineering Center Room 123',
        status: 'confirmed',
      },
      // Current/upcoming event
      {
        id: 'mock-2',
        summary: 'Team Meeting: Project Planning',
        description: 'Weekly team sync and project updates',
        start: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 2, 10, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        end: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 2, 11, 30).toISOString(),
          timeZone: 'America/Phoenix',
        },
        location: 'Virtual - Zoom',
        status: 'confirmed',
      },
      // Future event 1
      {
        id: 'mock-3',
        summary: 'AI Workshop: Building with Claude',
        description: 'Learn to build AI applications with Claude API',
        start: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 5, 18, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        end: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 5, 20, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        location: 'Innovation Lab',
        status: 'confirmed',
      },
      // Future event 2
      {
        id: 'mock-4',
        summary: 'Hackathon Kickoff',
        description: '24-hour hackathon event',
        start: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 7, 9, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        end: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 8, 9, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        location: 'Student Union',
        status: 'confirmed',
      },
      // Future event 3
      {
        id: 'mock-5',
        summary: 'Guest Speaker: Tech Industry',
        description: 'Industry expert sharing insights',
        start: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 10, 17, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        end: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 10, 18, 30).toISOString(),
          timeZone: 'America/Phoenix',
        },
        location: 'Auditorium A',
        status: 'confirmed',
      },
      // Future event 4
      {
        id: 'mock-6',
        summary: 'Code Review Session',
        description: 'Collaborative code review and best practices',
        start: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 14, 15, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        end: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 14, 17, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        location: 'CS Lab 101',
        status: 'confirmed',
      },
      // Future event 5 - Far out
      {
        id: 'mock-7',
        summary: 'End of Semester Showcase',
        description: 'Student project presentations',
        start: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 20, 16, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        end: {
          dateTime: new Date(currentYear, currentMonth, today.getDate() + 20, 19, 0).toISOString(),
          timeZone: 'America/Phoenix',
        },
        location: 'Grand Hall',
        status: 'confirmed',
      },
    ];

    // Filter events to only include those in the requested month
    return mockEvents.filter(event => {
      const eventDate = new Date(event.start.dateTime!);
      return eventDate.getMonth() === month && eventDate.getFullYear() === year;
    });
  }

  // Original API call code
  // Get the first day of the month and find what day of the week it falls on
  const firstDayOfMonth = new Date(year, month, 1);
  const firstDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sunday, 1 = Monday, etc.

  // Calculate the start date to include the previous month's visible days
  // We want to go back to the start of the week that contains the first day of the month
  const startDate = new Date(firstDayOfMonth);
  startDate.setDate(startDate.getDate() - firstDayOfWeek);

  // Get the last day of the month and find what day of the week it falls on
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const lastDayOfWeek = lastDayOfMonth.getDay();

  // Calculate the end date to include the next month's visible days
  // We want to go forward to the end of the week that contains the last day of the month
  const endDate = new Date(lastDayOfMonth);
  endDate.setDate(endDate.getDate() + (6 - lastDayOfWeek));
  endDate.setHours(23, 59, 59, 999);

  const timeMin = startDate.toISOString();
  const timeMax = endDate.toISOString();

  console.log('📅 getEventsForMonth called with:', { year, month, monthName: firstDayOfMonth.toLocaleString('default', { month: 'long' }) });
  console.log('📅 Calendar grid range:', {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    firstDayOfWeek,
    lastDayOfWeek
  });
  console.log('📅 timeMin:', timeMin, 'timeMax:', timeMax);

  return fetchCalendarEvents(calendarId, timeMin, timeMax);
}

/**
 * Get events for today
 */
export async function getEventsForToday(
  calendarId: string = GOOGLE_CALENDAR_ID
): Promise<CalendarEvent[]> {
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
  
  const timeMin = startOfDay.toISOString();
  const timeMax = endOfDay.toISOString();
  
  return fetchCalendarEvents(calendarId, timeMin, timeMax);
}

/**
 * Generate calendar subscription URL
 */
export function getCalendarSubscriptionUrl(calendarId: string = GOOGLE_CALENDAR_ID): string {
  // Use the specific ASU CBC Google Calendar URL
  return `https://calendar.google.com/calendar/u/0?cid=YWIxZDg0OWU1MWQ1ZGFiMjU5NzM0YTIzYjJiMTE3MTBmNzA5ODJlY2Q3MTJkNjcyOGQ1Nzc4MGUxZTFjNmRkMUBncm91cC5jYWxlbmRhci5nb29nbGUuY29t`;
}

/**
 * Generate "Add to Calendar" URL for a specific event
 */
export function getAddToCalendarUrl(event: CalendarEvent): string {
  const startDate = event.start.dateTime 
    ? new Date(event.start.dateTime)
    : new Date(event.start.date!);
  
  const endDate = event.end.dateTime 
    ? new Date(event.end.dateTime)
    : new Date(event.end.date!);
  
  const formatDateForGoogle = (date: Date): string => {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };
  
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.summary,
    dates: `${formatDateForGoogle(startDate)}/${formatDateForGoogle(endDate)}`,
    details: event.description || '',
    location: event.location || '',
  });
  
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Test function to debug calendar access
 */
export async function testCalendarAccess(): Promise<void> {
  console.log('🧪 Testing calendar access...');
  console.log('Environment variables:');
  console.log('- NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY:', !!process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY);
  console.log('- NEXT_PUBLIC_GOOGLE_CALENDAR_ID:', process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_ID);
  console.log('- GOOGLE_CALENDAR_API_KEY (server-side):', !!process.env.GOOGLE_CALENDAR_API_KEY);
  console.log('- GOOGLE_CALENDAR_ID (server-side):', process.env.GOOGLE_CALENDAR_ID);
  
  try {
    const events = await fetchCalendarEvents();
    console.log('✅ Calendar events test:', events.length, 'events found');
    
    if (events.length > 0) {
      console.log('📅 Sample event:', events[0]);
    }
  } catch (error) {
    console.error('❌ Calendar access test failed:', error);
  }
}
