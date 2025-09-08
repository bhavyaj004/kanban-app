import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';

const SECRET = 'your-secret-key'; // Match with auth route

export function verifyToken(req: NextRequest) {
  const auth = req.headers.get('Authorization');
  if (!auth || !auth.startsWith('Bearer ')) {
    throw new Error('Unauthorized');
  }
  return jwt.verify(auth.split(' ')[1], SECRET) as { userId: number };
}