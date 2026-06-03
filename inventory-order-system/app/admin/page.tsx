'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const UNITS = ['g', 'kg', 'ml', 'l', 'unit'];

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('products');
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);
  const [form, setForm] = useState({ name: '', description: '', category: '', sku: '', base_unit: 'g', base_price: '', stock_quantity: '' });
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const u = localStorage.getItem('user');
    const t = localStorage.getItem('token');
    if (!u || !t) { router.push('/login'); return; }
    const parsed = JSON.parse(u);
    if (parsed.role !== 'admin') { router.push('/seller'); return; }
    setUser(parsed);
    fetchProducts(t);
    fetchOrders(t);
  }, []);

  async function fetchProducts(token?: string) {
    const t = token || localStorage.getItem('token');
    const res = await fetch(`/api/products?search=${search}`, { headers: { authorization: `Bearer ${t}` } });
    const data = await res.json();
    setProducts(Array.isArray(data) ? data : []);
  }

  async function fetchOrders(token?: string) {
    const t = token || localStorage.getItem('token');
    const res = await fetch('/api/orders', { headers: { authorization: `Bearer ${t}` } });
    const data = await res.json();
    setOrders(Array.isArray(data) ? data : []);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const t = localStorage.getItem('token');
    const url = editProduct ? `/api/products/${editProduct.id}` : '/api/products';
    const method = editProduct ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', authorization: `Bearer ${t}` },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setMsg(editProduct ? 'Product updated!' : 'Product created!');
      setShowForm(false);
      setEditProduct(null);
      setForm({ name: '', description: '', category: '', sku: '', base_unit: 'g', base_price: '', stock_quantity: '' });
      fetchProducts();
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this product?')) return;
    const t = localStorage.getItem('token');
    await fetch(`/api/products/${id}`, { method: 'DELETE', headers: { authorization: `Bearer ${t}` } });
    fetchProducts();
  }

  function handleEdit(p: any) {
    setEditProduct(p);
    setForm({ name: p.name, description: p.description || '', category: p.category || '', sku: p.sku || '', base_unit: p.base_unit, base_price: p.base_price, stock_quantity: p.stock_quantity });
    setShowForm(true);
  }

  function logout() { localStorage.clear(); router.push('/login'); }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-blue-700 text-white px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">Inventory System - Admin</h1>
        <div className="flex items-center gap-4">
          <span className="text-blue-200">{user?.name}</span>
          <button onClick={logout} className="bg-blue-800 px-3 py-1 rounded hover:bg-blue-900">Logout</button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto p-6">
        {msg && <div className="bg-green-50 text-green-700 p-3 rounded mb-4">{msg}</div>}
        <div className="flex gap-4 mb-6">
          {['products', 'orders'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg font-medium capitalize ${activeTab === tab ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border'}`}>
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'products' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <div className="flex gap-2">
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search products..." className="border rounded-lg px-3 py-2 w-64" />
                <button onClick={() => fetchProducts()} className="bg-gray-200 px-4 py-2 rounded-lg">Search</button>
              </div>
              <button onClick={() => { setShowForm(true); setEditProduct(null); setForm({ name: '', description: '', category: '', sku: '', base_unit: 'g', base_price: '', stock_quantity: '' }); }}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Product</button>
            </div>

            {showForm && (
              <div className="bg-white p-6 rounded-xl shadow mb-6">
                <h2 className="text-lg font-bold mb-4">{editProduct ? 'Edit Product' : 'Add Product'}</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                  <input required placeholder="Product Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="border rounded-lg px-3 py-2" />
                  <input placeholder="SKU" value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} className="border rounded-lg px-3 py-2" />
                  <input placeholder="Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="border rounded-lg px-3 py-2" />
                  <select value={form.base_unit} onChange={e => setForm({ ...form, base_unit: e.target.value })} className="border rounded-lg px-3 py-2">
                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                  <input required type="number" step="0.000001" placeholder="Base Price (INR per base unit)" value={form.base_price} onChange={e => setForm({ ...form, base_price: e.target.value })} className="border rounded-lg px-3 py-2" />
                  <input required type="number" step="0.000001" placeholder="Stock Quantity" value={form.stock_quantity} onChange={e => setForm({ ...form, stock_quantity: e.target.value })} className="border rounded-lg px-3 py-2" />
                  <textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="border rounded-lg px-3 py-2 col-span-2" />
                  <div className="col-span-2 flex gap-2">
                    <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">{editProduct ? 'Update' : 'Create'}</button>
                    <button type="button" onClick={() => setShowForm(false)} className="bg-gray-200 px-6 py-2 rounded-lg">Cancel</button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white rounded-xl shadow overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>{['Name', 'SKU', 'Category', 'Base Unit', 'Price (INR)', 'Stock', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-sm font-medium text-gray-600">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 text-gray-500">{p.sku || '-'}</td>
                      <td className="px-4 py-3 text-gray-500">{p.category || '-'}</td>
                      <td className="px-4 py-3"><span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-sm">{p.base_unit}</span></td>
                      <td className="px-4 py-3">Rs.{parseFloat(p.base_price).toFixed(2)}</td>
                      <td className="px-4 py-3">{parseFloat(p.stock_quantity).toFixed(3)}</td>
                      <td className="px-4 py-3 flex gap-2">
                        <button onClick={() => handleEdit(p)} className="text-blue-600 hover:underline text-sm">Edit</button>
                        <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:underline text-sm">Delete</button>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No products found</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 && <div className="bg-white p-8 rounded-xl shadow text-center text-gray-400">No orders yet</div>}
            {orders.map(order => (
              <div key={order.id} className="bg-white p-6 rounded-xl shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-lg">Order #{order.id}</h3>
                    <p className="text-gray-500 text-sm">By: {order.user_name} ({order.user_email})</p>
                    <p className="text-gray-500 text-sm">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm font-medium">{order.status}</span>
                    <p className="text-xl font-bold text-green-600 mt-1">Rs.{parseFloat(order.total_amount).toFixed(2)}</p>
                  </div>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50"><tr>
                    {['Product', 'Ordered Qty', 'Base Qty', 'Unit Price', 'Total'].map(h => (
                      <th key={h} className="px-3 py-2 text-left text-gray-600">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {order.items?.map((item: any, idx: number) => (
                      <tr key={idx} className="border-t">
                        <td className="px-3 py-2 font-medium">{item.product_name}</td>
                        <td className="px-3 py-2">{item.quantity} {item.unit}</td>
                        <td className="px-3 py-2">{parseFloat(item.quantity_in_base_unit).toFixed(4)} {item.base_unit}</td>
                        <td className="px-3 py-2">Rs.{parseFloat(item.unit_price).toFixed(4)}/{item.base_unit}</td>
                        <td className="px-3 py-2 font-medium text-green-600">Rs.{parseFloat(item.total_price).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}