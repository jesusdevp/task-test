import { NextResponse } from 'next/server';

// Function to validate task name (allows special characters)
const validateTaskName = (name: string): boolean => {
  // Allow letters, numbers, spaces, and basic special characters
  const pattern = /^[a-zA-Z0-9\s\-_@.!#$%^&*()]+$/;
  return pattern.test(name);
};

export async function POST(request: Request) {
  try {
    const { taskName } = await request.json();
    
    if (!taskName || typeof taskName !== 'string') {
      return NextResponse.json(
        { valid: false, error: 'Task name is required and must be a string' },
        { status: 400 }
      );
    }

    // Check if task name is empty or just whitespace
    if (!taskName.trim()) {
      return NextResponse.json(
        { valid: false, error: 'Task name cannot be empty' },
        { status: 400 }
      );
    }

    // Validate task name with special characters
    const isValid = validateTaskName(taskName);
    
    if (!isValid) {
      return NextResponse.json(
        { 
          valid: false, 
          error: 'Task name contains invalid characters. Allowed: letters, numbers, spaces, and -_@.!#$%^&*()' 
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ valid: true });
  } catch (error) {
    console.error('Task validation error:', error);
    return NextResponse.json(
      { valid: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}