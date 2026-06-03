import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import jwt from 'jsonwebtoken';

function getUser(req: NextRequest) {
  const auth = req.headers.get('authorization');

  if (!auth) return null;

  try {
    return jwt.verify(
      auth.replace('Bearer ', ''),
      process.env.JWT_SECRET!
    ) as any;
  } catch {
    return null;
  }
}


export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getUser(req);

  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const { id } = await params;

  const {
    name,
    description,
    category,
    sku,
    base_unit,
    base_price,
    stock_quantity
  } = await req.json();

  try {
    const result = await pool.query(
      `UPDATE products 
       SET name=$1,
           description=$2,
           category=$3,
           sku=$4,
           base_unit=$5,
           base_price=$6,
           stock_quantity=$7
       WHERE id=$8
       RETURNING *`,
      [
        name,
        description,
        category,
        sku,
        base_unit,
        base_price,
        stock_quantity,
        id
      ]
    );

    return NextResponse.json(result.rows[0]);

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}


export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getUser(req);

  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const { id } = await params;

  try {
    await pool.query(
      'DELETE FROM products WHERE id=$1',
      [id]
    );

    return NextResponse.json({
      success: true
    });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}