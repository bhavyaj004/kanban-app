import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { verifyToken } from '../utils/auth';

const prisma = new PrismaClient();

const columnSchema = z.object({
  name: z.string().min(1),
  boardId: z.number(),
  order: z.number().optional(),
});

export async function GET(req: NextRequest) {
  try {
    verifyToken(req);
    const { searchParams } = new URL(req.url);
    const boardId = parseInt(searchParams.get('boardId') || '0');
    const columns = await prisma.column.findMany({
      where: { boardId },
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(columns);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    verifyToken(req);
    const body = await req.json();
    const data = columnSchema.parse(body);
    const maxOrder = await prisma.column.aggregate({ where: { boardId: data.boardId }, _max: { order: true } });
    const column = await prisma.column.create({ data: { ...data, order: (maxOrder._max.order || 0) + 1 } });
    return NextResponse.json(column, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors }, { status: 400 });
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    verifyToken(req);
    const body = await req.json();
    const { id, ...data } = z.object({ id: z.number(), ...columnSchema.shape }).parse(body);
    const column = await prisma.column.update({ where: { id }, data });
    return NextResponse.json(column);
  } catch (error) {
    return NextResponse.json({ error: 'Not Found or Invalid' }, { status: 404 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    verifyToken(req);
    const { id } = z.object({ id: z.number() }).parse(await req.json());
    await prisma.column.delete({ where: { id } });
    return NextResponse.json({ message: 'Deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
}