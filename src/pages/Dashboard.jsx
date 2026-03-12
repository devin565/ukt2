import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // Admin states
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({ name: "", price: "", image: "", tag: "", description: "", stock: 0, category: "" });
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailQuantity, setDetailQuantity] = useState(1);

  const fetchProducts = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/products");
      const data = await response.json();
      setProducts(data);
    } catch (err) {
      console.error("Failed to fetch products:", err);
    }
  };

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    if (!token || !storedUser) {
      navigate("/");
    } else {
      const parsedUser = JSON.parse(storedUser);
      if (parsedUser.role === undefined) {
        alert("Session updated. Please log in again.");
        handleLogout();
        return;
      }
      setUser(parsedUser);
      fetchProducts();
    }
  }, [navigate]);

  const handleAdminAction = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    const method = editingProduct ? "POST" : "POST"; // Both are POST in my backend for simplicity (update is /update/:id)
    const url = editingProduct 
      ? `http://localhost:5000/api/products/update/${editingProduct.id}`
      : "http://localhost:5000/api/products";

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(productForm)
      });

      if (response.ok) {
        setIsAdminModalOpen(false);
        setEditingProduct(null);
        setProductForm({ name: "", price: "", image: "", tag: "", description: "", stock: 0, category: "" });
        fetchProducts();
      } else {
        alert("Gagal menyimpan produk");
      }
    } catch (err) {
      console.error("Admin action failed:", err);
    }
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    
    // Clean price for editing: remove currency symbols and formatting if it's a numeric-like string
    // But keep it as is if it's already a clean number or if it needs manual cleanup by user
    let cleanPrice = product.price;
    if (cleanPrice.includes("Rp") || cleanPrice.includes("$")) {
      cleanPrice = cleanPrice.replace(/[^\d]/g, "");
      // Potentially re-add Rp for consistency if the user prefers, 
      // but usually editing raw numbers is easier. 
      // Let's stick to the raw number for the input.
    }

    setProductForm({ 
      name: product.name, 
      price: cleanPrice, 
      image: product.image, 
      tag: product.tag || "",
      description: product.description || "",
      stock: product.stock || 0,
      category: product.category || ""
    });
    setIsAdminModalOpen(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus produk ini?")) return;

    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:5000/api/products/${id}`, {
        method: "DELETE",
        headers: { 
          "Authorization": `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchProducts();
      } else {
        alert("Gagal menghapus produk");
      }
    } catch (err) {
      console.error("Delete product failed:", err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  const handleQuantityChange = (id, change) => {
    setQuantities(prev => {
      const current = prev[id] || 1;
      const newQuantity = Math.max(1, current + change);
      return { ...prev, [id]: newQuantity };
    });
  };

  const openProductDetail = async (product) => {
    try {
      const response = await fetch(`http://localhost:5000/api/products/${product.id}`);
      const data = await response.json();
      if (response.ok) {
        setSelectedProduct(data);
        setDetailQuantity(1);
      } else {
        // Fallback to local data if fetch fails
        setSelectedProduct(product);
        setDetailQuantity(1);
      }
    } catch (err) {
      console.error("Failed to fetch product details:", err);
      setSelectedProduct(product);
      setDetailQuantity(1);
    }
  };

  const addToCart = (laptop) => {
    const quantity = quantities[laptop.id] || 1;
    const existingItemIndex = cart.findIndex(item => item.id === laptop.id);
    
    if (existingItemIndex >= 0) {
      const newCart = [...cart];
      newCart[existingItemIndex].quantity += quantity;
      setCart(newCart);
    } else {
      setCart([...cart, { ...laptop, quantity }]);
    }
    
    alert(`${quantity} ${laptop.name} ditambahkan ke keranjang!`);
    
    setQuantities(prev => ({ ...prev, [laptop.id]: 1 }));
    if (selectedProduct && selectedProduct.id === laptop.id) {
      setSelectedProduct(null);
      setDetailQuantity(1);
    }
  };

  const removeFromCart = (laptopId) => {
    setCart(cart.filter(item => item.id !== laptopId));
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => {
      // Improved price parsing to handle "Rp", "$", commas, and dots
      const numericPrice = parseFloat(item.price.replace(/[^\d]/g, ""));
      return total + (numericPrice * item.quantity);
    }, 0);
  };

  const formatRupiah = (number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(number);
  };

  if (!user) return <div className="loading">Memuat...</div>;

  return (
    <div className="dashboard-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <span className="logo-icon">💻</span>
          <h2>DeponLaptops</h2>
        </div>
        <div className="nav-actions">
          <span className="welcome-text">Halo, {user.username}</span>
          <Link to="/orders" className={`history-link ${user.role === 'admin' ? 'admin-history-link' : ''}`}>
            {user.role === 'admin' ? '📑 Kelola Pesanan' : '📦 Riwayat'}
          </Link>
          <button className="cart-btn" onClick={() => setIsCartOpen(true)}>
            🛒 Keranjang ({cart.reduce((total, item) => total + item.quantity, 0)})
          </button>
          <button className="logout-btn" onClick={handleLogout}>Keluar</button>
        </div>
      </nav>

      {/* Cart Modal */}
      {isCartOpen && (
        <div className="cart-modal-overlay">
          <div className="cart-modal">
            <div className="cart-header">
              <h3>Keranjang Anda</h3>
              <button className="close-cart-btn" onClick={() => setIsCartOpen(false)}>×</button>
            </div>
            <div className="cart-items">
              {cart.length === 0 ? (
                <p className="empty-cart">Keranjang Anda kosong.</p>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="cart-item">
                    <img src={item.image} alt={item.name} className="cart-item-img" />
                    <div className="cart-item-details">
                      <h4>{item.name}</h4>
                      <p className="cart-item-price">{item.price.includes("Rp") ? item.price : formatRupiah(parseFloat(item.price.replace(/[^\d]/g, "")))} x {item.quantity}</p>
                    </div>
                    <button className="remove-item-btn" onClick={() => removeFromCart(item.id)}>Hapus</button>
                  </div>
                ))
              )}
            </div>
            {cart.length > 0 && (
              <div className="cart-footer">
                <div className="cart-total">
                  <span>Total:</span>
                  <span>{formatRupiah(getCartTotal())}</span>
                </div>
                <button className="checkout-btn" onClick={async () => {
                  const token = localStorage.getItem("token");
                  const orderData = {
                    items: cart,
                    total: getCartTotal()
                  };

                  try {
                    const response = await fetch("http://localhost:5000/api/orders", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                      },
                      body: JSON.stringify(orderData)
                    });

                    if (response.ok) {
                      setCart([]);
                      setIsCartOpen(false);
                      navigate('/orders');
                    } else {
                      alert("Checkout gagal. Silakan coba lagi.");
                    }
                  } catch (err) {
                    console.error("Checkout error:", err);
                    alert("Terjadi kesalahan saat checkout.");
                  }
                }}>Lanjutkan ke Pembayaran</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hero Section */}
      <header className="hero">
        <div className="hero-content">
          <h1>Temukan Laptop Impian Anda</h1>
          <p>Jelajahi koleksi laptop premium kami untuk gaming, bisnis, dan kreativitas.</p>
        </div>
      </header>

      {/* Product Grid */}
      <main className="product-section">
        <div className="section-header">
          <h3>Laptop Unggulan</h3>
          <div className="admin-controls">
            {user.role === 'admin' && (
              <button className="add-product-btn" onClick={() => {
                setEditingProduct(null);
                setProductForm({ name: "", price: "", image: "", tag: "", description: "", stock: 0, category: "" });
                setIsAdminModalOpen(true);
              }}>+ Tambah Produk</button>
            )}
          </div>

        </div>

        <div className="product-grid">
          {products.map((laptop) => (
            <div key={laptop.id} className="product-card" onClick={() => openProductDetail(laptop)}>
              <div className="product-image-wrapper">
                {laptop.tag && <span className="product-badge">{laptop.tag}</span>}
                <img src={laptop.image} alt={laptop.name} className="product-image" />
                {user.role === 'admin' && (
                  <div className="admin-product-actions" onClick={(e) => e.stopPropagation()}>
                    <button className="edit-product-btn" onClick={() => openEditModal(laptop)}>Ubah</button>
                    <button className="delete-product-btn" onClick={() => handleDeleteProduct(laptop.id)}>Hapus</button>
                  </div>
                )}
              </div>
              <div className="product-info">
                <h4>{laptop.name}</h4>
                <p className="price">{laptop.price.includes("Rp") ? laptop.price : formatRupiah(parseFloat(laptop.price.replace(/[^\d]/g, "")))}</p>
                <div className="quantity-control" onClick={(e) => e.stopPropagation()}>
                  <button className="qty-btn" onClick={() => handleQuantityChange(laptop.id, -1)}>-</button>
                  <span className="qty-amount">{quantities[laptop.id] || 1}</span>
                  <button className="qty-btn" onClick={() => handleQuantityChange(laptop.id, 1)}>+</button>
                </div>
                <button className="add-to-cart-btn" onClick={(e) => {
                  e.stopPropagation();
                  addToCart(laptop);
                }}>Tambah ke Keranjang</button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="detail-modal-overlay" onClick={() => setSelectedProduct(null)}>
          <div className="detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="detail-container">
              <div className="detail-image-section">
                <img src={selectedProduct.image} alt={selectedProduct.name} className="detail-image" />
              </div>
              <div className="detail-info-section">
                <div className="detail-header">
                  <h2 className="detail-title">{selectedProduct.name}</h2>
                  <div className="detail-tag-container">
                    <span className="detail-category">Kategori: <span className="category-badge">{selectedProduct.category || selectedProduct.tag || "MAINAN"}</span></span>
                  </div>
                </div>

                <div className="detail-price-row">
                  <h3 className="detail-price">{selectedProduct.price.includes("Rp") ? selectedProduct.price : formatRupiah(parseFloat(selectedProduct.price.replace(/[^\d]/g, "")))}</h3>
                  <span className="status-badge available">{selectedProduct.stock > 0 ? "TERSEDIA" : "STOK HABIS"}</span>
                </div>

                <p className="detail-stock">Stok: {selectedProduct.stock || 2}</p>

                <div className="description-box">
                  <p className="description-label">Deskripsi:</p>
                  <p className="description-text">
                    {selectedProduct.description || `kartu ${selectedProduct.tag || "ULTRA RARE"} hanya ada satu di dunia`}
                  </p>
                </div>

                <div className="detail-action-divider"></div>

                <div className="detail-actions">
                  <p className="action-label">Beli Produk</p>
                  <div className="buy-controls">
                    <div className="detail-quantity-control">
                      <p className="jumlah-label">Jumlah:</p>
                      <div className="qty-input-group">
                        <button className="detail-qty-btn" onClick={() => setDetailQuantity(Math.max(1, detailQuantity - 1))}>-</button>
                        <span className="detail-qty-number">{detailQuantity}</span>
                        <button className="detail-qty-btn" onClick={() => setDetailQuantity(detailQuantity + 1)}>+</button>
                      </div>
                    </div>
                    <button className="detail-buy-btn" onClick={() => {
                      if (selectedProduct.stock <= 0) {
                        alert("Maaf, stok produk ini telah habis.");
                        return;
                      }
                      setQuantities(prev => ({ ...prev, [selectedProduct.id]: detailQuantity }));
                      addToCart(selectedProduct);
                    }}>Beli Sekarang</button>
                  </div>
                  <button className="detail-back-link" onClick={() => setSelectedProduct(null)}>← Kembali ke Katalog</button>
                </div>
              </div>
              <button className="detail-close-btn" onClick={() => setSelectedProduct(null)}>×</button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Product Modal */}
      {isAdminModalOpen && (
        <div className="cart-modal-overlay"> {/* Reuse overlay style */}
          <div className="admin-modal">
            <div className="cart-header">
              <h3>{editingProduct ? "Ubah Produk" : "Tambah Produk Baru"}</h3>
              <button className="close-cart-btn" onClick={() => setIsAdminModalOpen(false)}>×</button>
            </div>
            <form className="admin-form" onSubmit={handleAdminAction}>
              <div className="form-group">
                <label>Nama Produk</label>
                <input 
                  type="text" 
                  value={productForm.name} 
                  onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label>Harga (contoh: Rp 1.000.000)</label>
                <input 
                  type="text" 
                  value={productForm.price} 
                  onChange={(e) => setProductForm({...productForm, price: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label>URL Gambar</label>
                <input 
                  type="text" 
                  value={productForm.image} 
                  onChange={(e) => setProductForm({...productForm, image: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Kategori (contoh: Bisnis, Game)</label>
                <input 
                  type="text" 
                  value={productForm.category} 
                  onChange={(e) => setProductForm({...productForm, category: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Stok</label>
                <input 
                  type="number" 
                  value={productForm.stock} 
                  onChange={(e) => setProductForm({...productForm, stock: parseInt(e.target.value) || 0})}
                />
              </div>
              <div className="form-group">
                <label>Deskripsi</label>
                <textarea 
                  value={productForm.description} 
                  onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                  rows="3"
                  style={{ padding: "0.8rem", borderRadius: "6px", border: "1px solid #ddd" }}
                />
              </div>
              <button type="submit" className="save-product-btn">
                {editingProduct ? "Perbarui Produk" : "Buat Produk"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <p>&copy; 2024 TechLaptops. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default Dashboard;

