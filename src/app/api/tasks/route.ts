import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { verifyToken } from '../utils/auth';

const prisma = new PrismaClient();

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  columnId: z.number(),
  order: z.number().optional(),
  boardId: z.number(),
});

export async function GET(req: NextRequest) {
  try {
    verifyToken(req);
    const { searchParams } = new URL(req.url);
    const boardId = parseInt(searchParams.get('boardId') || '0');
    const tasks = await prisma.task.findMany({
      where: boardId ? { boardId } : undefined,
      orderBy: { order: 'asc' },
    });
    console.log(`Fetched tasks for board ${boardId}`); // Logging
    return NextResponse.json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    verifyToken(req);
    const body = await req.json();
    const data = taskSchema.parse(body);
    const maxOrder = await prisma.task.aggregate({ where: { columnId: data.columnId }, _max: { order: true } });
    const task = await prisma.task.create({ data: { ...data, order: (maxOrder._max.order || 0) + 1 } });
    console.log(`Created task: ${task.id}`); // Logging
    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    console.error('Error creating task:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    verifyToken(req);
    const body = await req.json();
    const { id, ...data } = z.object({ id: z.number(), ...taskSchema.shape }).parse(body);
    const task = await prisma.task.update({ where: { id }, data });
    console.log(`Updated task: ${id}`); // Logging
    return NextResponse.json(task);
  } catch (error) {
    console.error('Error updating task:', error);
    return NextResponse.json({ error: 'Not Found or Invalid' }, { status: 404 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    verifyToken(req);
    const { id } = z.object({ id: z.number() }).parse(await req.json());
    await prisma.task.delete({ where: { id } });
    console.log(`Deleted task: ${id}`); // Logging
    return NextResponse.json({ message: 'Deleted' });
  } catch (error) {
    console.error('Error deleting task:', error);
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
}