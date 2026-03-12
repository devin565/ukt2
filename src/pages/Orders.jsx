import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./OrdersStyle.css";

function Orders() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    if (!token || !storedUser) {
      navigate("/");
    } else {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      fetchOrders(token);
    }
  }, [navigate]);

  const formatRupiah = (number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(number);
  };

  const fetchOrders = async (token) => {
    try {
      // If admin, fetch all orders, otherwise fetch personal orders
      const endpoint = user?.role === 'admin' ? "/api/orders/all" : "/api/orders";
      const response = await fetch(`http://localhost:5000${endpoint}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await response.json();
      setOrders(data);
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}` 
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        fetchOrders(token);
      } else {
        alert("Gagal memperbarui status");
      }
    } catch (err) {
      console.error("Status update failed:", err);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to delete this order?")) return;

    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:5000/api/orders/${orderId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });

      if (response.ok) {
        fetchOrders(token);
      } else {
        alert("Gagal menghapus pesanan");
      }
    } catch (err) {
      console.error("Delete order failed:", err);
    }
  };

  if (!user) return <div className="loading">Memuat...</div>;

  return (
    <div className="orders-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <Link to="/dashboard" className="back-link">
            <span className="logo-icon">💻</span>
            <h2>DeponLaptops</h2>
          </Link>
        </div>
        <div className="nav-actions">
          <Link to="/dashboard" className="nav-link">Kembali ke Toko</Link>
          <span className="welcome-text">Halo, {user.username}</span>
        </div>
      </nav>

      <main className="orders-content">
        <div className="orders-header">
          <h2>Riwayat Pesanan Anda</h2>
          <p>Lihat dan lacak pembelian Anda sebelumnya</p>
        </div>

        {orders.length === 0 ? (
          <div className="no-orders">
            <p>Anda belum melakukan pemesanan apapun.</p>
            <Link to="/dashboard" className="shop-now-btn">Mulai Belanja</Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => (
              <div key={order.id} className={`order-card ${user.role === 'admin' ? 'admin-order-card' : ''}`}>
                <div className="order-header">
                  <div className="order-info">
                    {user.role === 'admin' && (
                      <span className="customer-name">Pelanggan: <strong>{order.username}</strong></span>
                    )}
                    <span className="order-date">Tanggal: {new Date(order.date).toLocaleDateString()}</span>
                    <span className="order-id">ID Pesanan: #{order.id}</span>
                    <span className={`order-status-badge ${order.status ? order.status.toLowerCase() : 'pending'}`}>
                      {order.status === 'Pending' ? 'Menunggu' : 
                       order.status === 'Processing' ? 'Diproses' :
                       order.status === 'Shipped' ? 'Dikirim' :
                       order.status === 'Delivered' ? 'Diterima' :
                       order.status === 'Cancelled' ? 'Dibatalkan' : 'Menunggu'}
                    </span>
                  </div>
                  <div className="order-total-header">
                    Total: {formatRupiah(order.total)}
                  </div>
                </div>

                {user.role === 'admin' && (
                  <div className="admin-order-controls">
                    <div className="status-selector">
                      <label>Status:</label>
                      <select 
                        value={order.status || 'Pending'} 
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        className={`status-select ${order.status ? order.status.toLowerCase() : 'pending'}`}
                      >
                        <option value="Pending">Menunggu</option>
                        <option value="Processing">Diproses</option>
                        <option value="Shipped">Dikirim</option>
                        <option value="Delivered">Diterima</option>
                        <option value="Cancelled">Dibatalkan</option>
                      </select>
                    </div>
                    <button 
                      className="delete-order-btn" 
                      onClick={() => handleDeleteOrder(order.id)}
                    >
                      🗑️ Hapus Pesanan
                    </button>
                  </div>
                )}
                
                <div className="order-items">
                  {order.items.map((item, index) => (
                    <div key={`${order.id}-${index}`} className="order-item">
                      <img src={item.image} alt={item.name} className="order-item-img" />
                      <div className="order-item-details">
                        <h4>{item.name}</h4>
                        <p className="order-item-price">
                          {item.price.includes("Rp") ? item.price : formatRupiah(parseFloat(item.price.replace(/[^\d]/g, "")))} <span className="order-item-qty">x {item.quantity}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Orders;
