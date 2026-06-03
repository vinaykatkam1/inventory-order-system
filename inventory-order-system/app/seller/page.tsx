'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const UNIT_CONVERSIONS: Record<string, string[]> = {
  g: ['g', 'kg'], kg: ['kg', 'g'], ml: ['ml', 'l'], l: ['l', 'ml'], unit: ['unit'],
};
const CONVERSION_FACTORS: Record<string, Record<string, number>> = {
  g: { g: 1, kg: 0.001 }, kg: { kg: 1, g: 1000 },
  ml: { ml: 1, l: 0.001 }, l: { l: 1, ml: 1000 }, unit: { unit: 1 },
};

export default function SellerPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('browse');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    const u = localStorage.getItem('user');
    const t = localStorage.getItem('token');
    if (!u || !t) { router.push('/login'); return; }
    setUser(JSON.parse(u));
    fetchProducts(t);
    fetchOrders(t);
  }, []);

  async function fetchProducts(token?: string) {
    const t = token || localStorage.getItem('token');
    const res = await fetch(`/api/products?search=${search}`);
    const data = await res.json();
    setProducts(Array.isArray(data) ? data : []);
  }

  async function fetchOrders(token?: string) {
    const t = token || localStorage.getItem('token');
    const res = await fetch('/api/orders', { headers: { authorization: `Bearer ${t}` } });
    const data = await res.json();
    setOrders(Array.isArray(data) ? data : []);
  }

  function addToCart(product: any) {
    const exists = cart.find(c => c.product_id === product.id);
    if (exists) return;
    setCart([...cart, { product_id: product.id, product_name: product.name, base_unit: product.base_unit, base_price: product.base_price, quantity: 1, unit: product.base_unit }]);
  }

  function updateCartItem(index: number, field: string, value: any) {
    const updated = [...cart];
    updated[index] = { ...updated[index], [field]: value };
    setCart(updated);
  }

  function removeFromCart(index: number) { setCart(cart.filter((_, i) => i !== index)); }

  function calculatePrice(item: any) {
    const factor = CONVERSION_FACTORS[item.unit]?.[item.base_unit] || 1;
    return item.quantity * factor * parseFloat(item.base_price);
  }

  function cartTotal() { return cart.reduce((sum, item) => sum + calculatePrice(item), 0); }

  async function placeOrder() {
    if (cart.length === 0) return;
    setPlacing(true);
    const t = localStorage.getItem('token');
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authorization: `Bearer ${t}` },
      body: JSON.stringify({ items: cart.map(c => ({ product_id: c.product_id, quantity: parseFloat(c.quantity), unit: c.unit })) }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Order #${data.order_id} placed! Total: Rs.${parseFloat(data.total_amount).toFixed(2)}`);
      setCart([]);
      fetchOrders();
      setActiveTab('orders');
    } else {
      setMsg(`Error: ${data.error}`);
    }
    setPlacing(false);
  }

  function logout() { localStorage.clear(); router.push('/login'); }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-green-700 text-white px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">Inventory System - Seller</h1>
        <div className="flex items-center gap-4">
          {cart.length > 0 && (
            <button onClick={() => setActiveTab('cart')} className="bg-green-600 px-3 py-1 rounded hover:bg-green-800">
              Cart ({cart.length})
            </button>
          )}
          <span className="text-green-200">{user?.name}</span>
          <button onClick={logout} className="bg-green-800 px-3 py-1 rounded hover:bg-green-900">Logout</button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto p-6">
        {msg && <div className="bg-green-50 text-green-700 p-3 rounded mb-4">{msg}</div>}
        <div className="flex gap-4 mb-6">
          {['browse', 'cart', 'orders'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg font-medium capitalize ${activeTab === tab ? 'bg-green-600 text-white' : 'bg-white text-gray-600 border'}`}>
              {tab}{tab === 'cart' && cart.length > 0 ? ` (${cart.length})` : ''}
            </button>
          ))}
        </div>

        {activeTab === 'browse' && (
          <div>
            <div className="flex gap-2 mb-4">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." className="border rounded-lg px-3 py-2 w-64" />
              <button onClick={() => fetchProducts()} className="bg-gray-200 px-4 py-2 rounded-lg">Search</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map(p => (
                <div key={p.id} className="bg-white p-5 rounded-xl shadow hover:shadow-md">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg">{p.name}</h3>
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-sm">{p.base_unit}</span>
                  </div>
                  {p.category && <p className="text-gray-400 text-sm mb-1">{p.category}</p>}
                  {p.sku && <p className="text-gray-400 text-sm mb-1">SKU: {p.sku}</p>}
                  {p.description && <p className="text-gray-500 text-sm mb-3">{p.description}</p>}
                  <p className="text-green-600 font-bold text-lg mb-1">Rs.{parseFloat(p.base_price).toFixed(2)}<span className="text-gray-400 text-sm font-normal">/{p.base_unit}</span></p>
                  <p className="text-gray-400 text-sm mb-3">Stock: {parseFloat(p.stock_quantity).toFixed(2)} {p.base_unit}</p>
                  <button onClick={() => addToCart(p)} disabled={!!cart.find(c => c.product_id === p.id)}
                    className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed">
                    {cart.find(c => c.product_id === p.id) ? 'Added to Cart' : 'Add to Cart'}
                  </button>
                </div>
              ))}
              {products.length === 0 && <p className="text-gray-400 col-span-3 text-center py-8">No products found</p>}
            </div>
          </div>
        )}

        {activeTab === 'cart' && (
          <div>
            {cart.length === 0 ? (
              <div className="bg-white p-8 rounded-xl shadow text-center text-gray-400">Cart is empty</div>
            ) : (
              <div>
                <div className="bg-white rounded-xl shadow overflow-hidden mb-4">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>{['Product', 'Quantity', 'Unit', 'Calculated Price', ''].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-sm font-medium text-gray-600">{h}</th>
                      ))}</tr>
                    </thead>
                    <tbody>
                      {cart.map((item, i) => (
                        <tr key={i} className="border-b">
                          <td className="px-4 py-3 font-medium">{item.product_name}</td>
                          <td className="px-4 py-3">
                            <input type="number" min="0.001" step="0.001" value={item.quantity}
                              onChange={e => updateCartItem(i, 'quantity', e.target.value)}
                              className="border rounded px-2 py-1 w-24" />
                          </td>
                          <td className="px-4 py-3">
                            <select value={item.unit} onChange={e => updateCartItem(i, 'unit', e.target.value)} className="border rounded px-2 py-1">
                              {(UNIT_CONVERSIONS[item.base_unit] || [item.base_unit]).map(u => (
                                <option key={u} value={u}>{u}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 font-medium text-green-600">Rs.{calculatePrice(item).toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <button onClick={() => removeFromCart(i)} className="text-red-500 hover:underline text-sm">Remove</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bg-white p-4 rounded-xl shadow flex justify-between items-center">
                  <p className="text-xl font-bold">Total: <span className="text-green-600">Rs.{cartTotal().toFixed(2)}</span></p>
                  <button onClick={placeOrder} disabled={placing}
                    className="bg-green-600 text-white px-8 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium">
                    {placing ? 'Placing...' : 'Place Order'}
                  </button>
                </div>
              </div>
            )}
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
                    <p className="text-gray-500 text-sm">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm">{order.status}</span>
                    <p className="text-xl font-bold text-green-600 mt-1">Rs.{parseFloat(order.total_amount).toFixed(2)}</p>
                  </div>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-gray-50"><tr>
                    {['Product', 'Ordered', 'Base Qty', 'Unit Price', 'Total'].map(h => (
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