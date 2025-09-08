import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { verifyToken } from '../utils/auth';

const prisma = new PrismaClient();

const boardSchema = z.object({
  name: z.string().min(1, 'Name is required'),
});

export async function GET(req: NextRequest) {
  try {
    const { userId } = verifyToken(req);
    const boards = await prisma.board.findMany({
      where: { userId },
      include: { columns: true, tasks: true },
    });
    console.log('Fetched boards'); // Logging
    return NextResponse.json(boards);
  } catch (error) {
    console.error('Error fetching boards:', error);
    return NextResponse.json({ error: 'Unauthorized or Internal Error' }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = verifyToken(req);
    const body = await req.json();
    const { name } = boardSchema.parse(body);
    const board = await prisma.board.create({ data: { name, userId } });
    await prisma.column.createMany({
      data: [
        { name: 'TODO', order: 1, boardId: board.id },
        { name: 'DOING', order: 2, boardId: board.id },
        { name: 'DONE', order: 3, boardId: board.id },
      ],
    });
    console.log(`Created board: ${board.id}`); // Logging
    return NextResponse.json(board, { status: 201 });
  } catch (error) {
    console.error('Error creating board:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Unauthorized or Internal Error' }, { status: 401 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    verifyToken(req);
    const body = await req.json();
    const { id, name } = z.object({ id: z.number(), name: z.string().min(1) }).parse(body);
    const board = await prisma.board.update({ where: { id }, data: { name } });
    console.log(`Updated board: ${id}`); // Logging
    return NextResponse.json(board);
  } catch (error) {
    console.error('Error updating board:', error);
    return NextResponse.json({ error: 'Not Found or Invalid' }, { status: 404 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    verifyToken(req);
    const { id } = z.object({ id: z.number() }).parse(await req.json());
    await prisma.board.delete({ where: { id } });
    console.log(`Deleted board: ${id}`); // Logging
    return NextResponse.json({ message: 'Deleted' });
  } catch (error) {
    console.error('Error deleting board:', error);
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
}