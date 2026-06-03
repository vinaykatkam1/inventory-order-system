import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import jwt from 'jsonwebtoken';

function getUser(req: NextRequest) {
  const auth = req.headers.get('authorization');
  if (!auth) return null;
  try {
    return jwt.verify(auth.replace('Bearer ', ''), process.env.JWT_SECRET!) as any;
  } catch { return null; }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  try {
    let query = 'SELECT * FROM products WHERE 1=1';
    const params: any[] = [];
    if (search) { params.push(`%${search}%`); query += ` AND (name ILIKE $${params.length} OR sku ILIKE $${params.length})`; }
    if (category) { params.push(category); query += ` AND category = $${params.length}`; }
    query += ' ORDER BY created_at DESC';
    const result = await pool.query(query, params);
    return NextResponse.json(result.rows);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { name, description, category, sku, base_unit, base_price, stock_quantity } = await req.json();
  try {
    const result = await pool.query(
      `INSERT INTO products (name, description, category, sku, base_unit, base_price, stock_quantity)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [name, description, category, sku, base_unit, base_price, stock_quantity]
    );
    return NextResponse.json(result.rows[0]);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}