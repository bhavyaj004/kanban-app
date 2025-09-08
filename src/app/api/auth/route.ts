import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const prisma = new PrismaClient();
const SECRET = 'your-secret-key'; // Change this in production! Use env var.

const signupSchema = z.object({ email: z.string().email(), password: z.string().min(6) });
const loginSchema = z.object({ email: z.string().email(), password: z.string() });

export async function POST(req: NextRequest) {
  const body = await req.json();
  const mode = body.mode;  // Get mode from body

  if (mode === 'signup') {
    try {
      const { email, password } = signupSchema.parse(body);
      const hashed = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({ data: { email, password: hashed } });
      const token = jwt.sign({ userId: user.id }, SECRET);
      return NextResponse.json({ token });
    } catch (error) {
      console.error('Signup error:', error);
      return NextResponse.json({ error: 'Invalid or User Exists' }, { status: 400 });
    }
  }

  if (mode === 'login') {
    try {
      const { email, password } = loginSchema.parse(body);
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return NextResponse.json({ error: 'Invalid Credentials' }, { status: 401 });
      }
      const token = jwt.sign({ userId: user.id }, SECRET);
      return NextResponse.json({ token });
    } catch (error) {
      console.error('Login error:', error);
      return NextResponse.json({ error: 'Invalid' }, { status: 400 });
    }
  }

  return NextResponse.json({ error: 'Invalid Mode' }, { status: 400 });
}