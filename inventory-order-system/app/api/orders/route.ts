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

const CONVERSIONS: Record<string, Record<string, number>> = {
  g:   { g: 1, kg: 0.001 },
  kg:  { kg: 1, g: 1000 },
  ml:  { ml: 1, l: 0.001 },
  l:   { l: 1, ml: 1000 },
  unit:{ unit: 1 },
};

function convertToBase(quantity: number, fromUnit: string, toUnit: string): number {
  if (fromUnit === toUnit) return quantity;
  const factor = CONVERSIONS[fromUnit]?.[toUnit];
  if (!factor) throw new Error(`Cannot convert ${fromUnit} to ${toUnit}`);
  return quantity * factor;
}

export async function POST(req: NextRequest) {
  const user = getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { items } = await req.json();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let totalAmount = 0;
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, status, total_amount) VALUES ($1, 'pending', 0) RETURNING *`,
      [user.id]
    );
    const orderId = orderResult.rows[0].id;

    for (const item of items) {
      const productResult = await client.query('SELECT * FROM products WHERE id=$1', [item.product_id]);
      const product = productResult.rows[0];
      if (!product) throw new Error(`Product ${item.product_id} not found`);
      const quantityInBase = convertToBase(item.quantity, item.unit, product.base_unit);
      const totalPrice = quantityInBase * parseFloat(product.base_price);
      totalAmount += totalPrice;
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit, quantity_in_base_unit, unit_price, total_price)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [orderId, item.product_id, item.quantity, item.unit, quantityInBase, product.base_price, totalPrice]
      );
    }

    await client.query('UPDATE orders SET total_amount=$1 WHERE id=$2', [totalAmount, orderId]);
    await client.query('COMMIT');
    return NextResponse.json({ success: true, order_id: orderId, total_amount: totalAmount });
  } catch (err: any) {
    await client.query('ROLLBACK');
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function GET(req: NextRequest) {
  const user = getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    let query = `
      SELECT o.*, u.name as user_name, u.email as user_email,
      json_agg(json_build_object(
        'id', oi.id,
        'product_id', oi.product_id,
        'product_name', p.name,
        'quantity', oi.quantity,
        'unit', oi.unit,
        'quantity_in_base_unit', oi.quantity_in_base_unit,
        'base_unit', p.base_unit,
        'unit_price', oi.unit_price,
        'total_price', oi.total_price
      )) as items
      FROM orders o
      JOIN users u ON o.user_id = u.id
      JOIN order_items oi ON oi.order_id = o.id
      JOIN products p ON oi.product_id = p.id
    `;
    const params: any[] = [];
    if (user.role !== 'admin') {
      params.push(user.id);
      query += ` WHERE o.user_id = $1`;
    }
    query += ' GROUP BY o.id, u.name, u.email ORDER BY o.created_at DESC';
    const result = await pool.query(query, params);
    return NextResponse.json(result.rows);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
