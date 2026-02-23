import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Edit, Trash2 } from 'lucide-react';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('bookings'); // 'bookings' or 'units'
    const [bookings, setBookings] = useState([]);

    // Unit Management State
    const [units, setUnits] = useState([]);
    const [showUnitModal, setShowUnitModal] = useState(false);
    const [editingUnit, setEditingUnit] = useState(null);
    const [unitForm, setUnitForm] = useState({
        name: '', description: '', total_stock: 0, price_per_day: 0, image_url: ''
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const fetchData = async () => {
        const token = localStorage.getItem('adminToken');
        if (!token) {
            navigate('/admin/login');
            return;
        }

        try {
            // Fetch Bookings
            const resBookings = await fetch('/api/admin/bookings', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const dataBookings = await resBookings.json();

            // Fetch Units
            const resUnits = await fetch('/api/admin/units', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const dataUnits = await resUnits.json();

            if (resBookings.ok && resUnits.ok) {
                setBookings(dataBookings.data);
                setUnits(dataUnits.data.filter(u => u.status !== 'deleted'));
            } else {
                setError(dataBookings.error || dataUnits.error);
                if (resBookings.status === 401 || resBookings.status === 403) {
                    localStorage.removeItem('adminToken');
                    navigate('/admin/login');
                }
            }
        } catch (err) {
            setError('Gagal mengambil data dari server');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const updateStatus = async (id, newStatus) => {
        const token = localStorage.getItem('adminToken');
        try {
            const response = await fetch(`/api/admin/bookings/${id}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });

            if (response.ok) {
                fetchData(); // Refresh list
            } else {
                alert('Gagal memperbarui status');
            }
        } catch (err) {
            alert('Error server');
        }
    };

    // --- Unit Management Functions ---
    const handleUnitFormChange = (e) => {
        const { name, value, type, files } = e.target;
        if (type === 'file') {
            setUnitForm(prev => ({ ...prev, imageFile: files[0] }));
        } else {
            setUnitForm(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSaveUnit = async (e) => {
        e.preventDefault();
        const token = localStorage.getItem('adminToken');
        const url = editingUnit ? `/api/admin/units/${editingUnit.id}` : '/api/admin/units';
        const method = editingUnit ? 'PUT' : 'POST';

        const formData = new FormData();
        formData.append('name', unitForm.name);
        formData.append('description', unitForm.description);
        formData.append('total_stock', parseInt(unitForm.total_stock));
        formData.append('price_per_day', parseInt(unitForm.price_per_day));
        formData.append('status', editingUnit ? editingUnit.status : 'active');
        if (unitForm.image_url) {
            formData.append('image_url', unitForm.image_url); // Fallback if no file uploaded but old url exists
        }
        if (unitForm.imageFile) {
            formData.append('image', unitForm.imageFile);
        }

        const payload = {
            ...unitForm,
            total_stock: parseInt(unitForm.total_stock),
            price_per_day: parseInt(unitForm.price_per_day),
            status: editingUnit ? editingUnit.status : 'active'
        };

        try {
            const response = await fetch(url, {
                method,
                headers: {
                    'Authorization': `Bearer ${token}`
                    // Do NOT set Content-Type to application/json, browser will set multipart/boundary automatically for FormData
                },
                body: formData
            });

            if (response.ok) {
                setShowUnitModal(false);
                fetchData();
            } else {
                const data = await response.json();
                alert(`Gagal menyimpan: ${data.error}`);
            }
        } catch (err) {
            alert('Error server');
        }
    };

    const handleDeleteUnit = async (id) => {
        if (!window.confirm('Apakah Anda yakin ingin menghapus unit ini?')) return;

        const token = localStorage.getItem('adminToken');
        try {
            const response = await fetch(`/api/admin/units/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                fetchData();
            } else {
                alert('Gagal menghapus unit');
            }
        } catch (err) {
            alert('Error server');
        }
    };

    const openAddUnitModal = () => {
        setEditingUnit(null);
        setUnitForm({ name: '', description: '', total_stock: 0, price_per_day: 0, image_url: '', imageFile: null });
        setShowUnitModal(true);
    };

    const openEditUnitModal = (unit) => {
        setEditingUnit(unit);
        setUnitForm({
            name: unit.name,
            description: unit.description,
            total_stock: unit.total_stock,
            price_per_day: unit.price_per_day,
            image_url: unit.image_url || '',
            imageFile: null
        });
        setShowUnitModal(true);
    };

    const handleLogout = () => {
        localStorage.removeItem('adminToken');
        navigate('/admin/login');
    };

    if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Memuat Dashboard...</div>;

    return (
        <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                <h1 className="heading-gradient">Admin Dashboard</h1>
                <button className="btn-solid" onClick={handleLogout} style={{ background: '#ff4c4c', color: 'white' }}>Logout</button>
                <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="file" accept="image/*" id="logoUpload" style={{ display: 'none' }} />
                    <label htmlFor="logoUpload" style={{ cursor: 'pointer', color: 'var(--primary-color)', fontWeight: 600 }}>
                        📤 Upload Logo
                    </label>
                    <button onClick={() => {
                        const input = document.getElementById('logoUpload');
                        if (input.files.length === 0) { alert('Pilih file logo terlebih dahulu'); return; }
                        const formData = new FormData();
                        formData.append('logo', input.files[0]);
                        const token = localStorage.getItem('adminToken');
                        fetch('/api/admin/logo', {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${token}` },
                            body: formData
                        })
                            .then(async res => {
                                const text = await res.text();
                                let data;
                                try {
                                    data = JSON.parse(text);
                                } catch (e) {
                                    throw new Error(`Respon non-JSON dari server: ${text.substring(0, 100)}`);
                                }

                                if (res.ok) {
                                    alert(data.message || 'Logo berhasil diupload');
                                    // Beri sedikit jeda lalu refresh agar logo baru muncul di header
                                    setTimeout(() => window.location.reload(), 500);
                                } else {
                                    alert(`Gagal: ${data.error || 'Server error'}`);
                                }
                            })
                            .catch(err => {
                                console.error('Upload error:', err);
                                alert(`Kesalahan: ${err.message}`);
                            });
                    }} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                        Upload
                    </button>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                <button
                    onClick={() => setActiveTab('bookings')}
                    style={{
                        padding: '10px 20px',
                        background: activeTab === 'bookings' ? 'var(--primary-color)' : 'transparent',
                        color: activeTab === 'bookings' ? '#fff' : 'var(--text-main)',
                        border: activeTab === 'bookings' ? 'none' : '1px solid var(--border-color)',
                        borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold'
                    }}>
                    Pesanan (Bookings)
                </button>
                <button
                    onClick={() => setActiveTab('units')}
                    style={{
                        padding: '10px 20px',
                        background: activeTab === 'units' ? 'var(--primary-color)' : 'transparent',
                        color: activeTab === 'units' ? '#fff' : 'var(--text-main)',
                        border: activeTab === 'units' ? 'none' : '1px solid var(--border-color)',
                        borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold'
                    }}>
                    Manajemen Unit
                </button>
            </div>

            {error ? (
                <div style={{ color: 'red' }}>Error: {error}</div>
            ) : (
                <>
                    {activeTab === 'bookings' && (
                        <div className="glass-panel" style={{ padding: '1rem', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                            <h2 style={{ marginBottom: '1.5rem', minWidth: '600px' }}>Daftar Booking</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
                                {bookings.map(b => (
                                    <div key={b.id} style={{ background: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px dashed var(--border-color)', paddingBottom: '0.75rem' }}>
                                            <div>
                                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Kode Booking</div>
                                                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--primary-color)' }}>{b.booking_code}</div>
                                            </div>
                                            <span style={{
                                                padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600,
                                                background: b.status === 'Menunggu Konfirmasi' ? 'rgba(217, 119, 6, 0.2)' :
                                                    b.status === 'Booking' ? 'rgba(37, 99, 235, 0.2)' :
                                                        b.status === 'Aktif' ? 'rgba(22, 163, 74, 0.2)' :
                                                            b.status === 'Selesai' ? 'rgba(100, 116, 139, 0.2)' : 'rgba(220, 38, 38, 0.2)',
                                                color: b.status === 'Menunggu Konfirmasi' ? '#d97706' :
                                                    b.status === 'Booking' ? '#2563eb' :
                                                        b.status === 'Aktif' ? '#16a34a' :
                                                            b.status === 'Selesai' ? '#64748b' : '#dc2626',
                                            }}>
                                                {b.status}
                                            </span>
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
                                            <div>
                                                <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Customer</div>
                                                <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                                                <div>{b.customer_phone}</div>
                                                <div style={{ color: 'var(--secondary-color)' }}>{b.instagram || '-'}</div>
                                            </div>
                                            <div>
                                                <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Waktu Sewa</div>
                                                <div style={{ fontWeight: 600 }}>{new Date(b.start_datetime).toLocaleDateString('id-ID')}</div>
                                                <div>s/d {new Date(b.end_datetime).toLocaleDateString('id-ID')}</div>
                                            </div>
                                        </div>

                                        <div style={{ fontSize: '0.9rem' }}>
                                            <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>Rincian & Total</div>
                                            <div style={{ fontWeight: 600, lineHeight: 1.4 }}>{b.unit_names}</div>
                                            <div style={{ fontWeight: 800, color: 'var(--primary-color)', marginTop: '4px', fontSize: '1.1rem' }}>Rp {b.total_price.toLocaleString('id-ID')}</div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                                            {b.ktp_image_url && (
                                                <a href={b.ktp_image_url} target="_blank" rel="noopener noreferrer" style={{ padding: '8px 12px', borderRadius: '6px', background: 'var(--surface-hover)', border: '1px solid var(--border-color)', color: 'var(--text-main)', textDecoration: 'none', fontSize: '0.85rem', flex: 1, textAlign: 'center', fontWeight: 600 }}>Lihat KTP</a>
                                            )}
                                            {b.status === 'Menunggu Konfirmasi' && (
                                                <>
                                                    <button onClick={() => updateStatus(b.id, 'Booking')} className="btn-solid" style={{ padding: '8px 12px', fontSize: '0.85rem', flex: 1 }}>Terima</button>
                                                    <button onClick={() => updateStatus(b.id, 'Ditolak')} style={{ background: 'transparent', color: '#dc2626', border: '1px solid #dc2626', borderRadius: '6px', padding: '8px 12px', fontSize: '0.85rem', flex: 1, cursor: 'pointer', fontWeight: 600 }}>Tolak</button>
                                                </>
                                            )}
                                            {b.status === 'Booking' && (
                                                <>
                                                    <button onClick={() => updateStatus(b.id, 'Aktif')} style={{ background: '#16a34a', color: 'white', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '0.85rem', flex: 1, cursor: 'pointer', fontWeight: 600 }}>Aktifkan / Serahkan Alat</button>
                                                    <button onClick={() => updateStatus(b.id, 'Dibatalkan')} style={{ background: 'transparent', color: '#dc2626', border: '1px solid #dc2626', borderRadius: '6px', padding: '8px 12px', fontSize: '0.85rem', flex: '1 1 100%', cursor: 'pointer', fontWeight: 600 }}>Batal</button>
                                                </>
                                            )}
                                            {b.status === 'Aktif' && (
                                                <button onClick={() => updateStatus(b.id, 'Selesai')} style={{ background: '#64748b', color: 'white', border: 'none', borderRadius: '6px', padding: '8px 12px', fontSize: '0.85rem', flex: 1, cursor: 'pointer', fontWeight: 600 }}>Unit Dikembalikan (Selesai)</button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {bookings.length === 0 && (
                                    <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', gridColumn: '1 / -1' }}>Belum ada data pesanan.</div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'units' && (
                        <div className="glass-panel" style={{ padding: '1rem', overflowX: 'auto' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                <h2>Manajemen Unit HT</h2>
                                <button className="btn-solid" onClick={openAddUnitModal} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px' }}>
                                    <Plus size={18} /> Tambah Unit
                                </button>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                                {units.map(u => (
                                    <div key={u.id} style={{ background: 'var(--surface-color)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column' }}>
                                        <div style={{ aspectRatio: '1/1', width: '100%', marginBottom: '1rem', borderRadius: '8px', overflow: 'hidden', background: '#000' }}>
                                            <img src={u.image_url} alt={u.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                            <h3 style={{ fontSize: '1.2rem', margin: 0 }}>{u.name}</h3>
                                            <span style={{ background: u.status === 'active' ? 'rgba(22, 163, 74, 0.2)' : 'rgba(217, 119, 6, 0.2)', color: u.status === 'active' ? '#16a34a' : '#d97706', padding: '4px 8px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600 }}>
                                                {u.status}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem', minHeight: '40px' }}>{u.description}</p>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                                            <div>
                                                <div style={{ color: 'var(--text-muted)' }}>Total Stok</div>
                                                <div style={{ fontWeight: 800 }}>{u.total_stock} Pcs</div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ color: 'var(--text-muted)' }}>Tarif / 24 Jam</div>
                                                <div style={{ fontWeight: 800, color: 'var(--primary-color)' }}>Rp {u.price_per_day.toLocaleString('id-ID')}</div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                                            <button onClick={() => openEditUnitModal(u)} style={{ background: 'var(--secondary-color)', color: 'white', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontWeight: 600 }}>
                                                <Edit size={16} /> Edit
                                            </button>
                                            <button onClick={() => handleDeleteUnit(u.id)} style={{ background: 'transparent', border: '1px solid #dc2626', color: '#dc2626', padding: '8px', borderRadius: '6px', cursor: 'pointer', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontWeight: 600 }}>
                                                <Trash2 size={16} /> Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {units.length === 0 && (
                                    <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', gridColumn: '1 / -1' }}>Belum ada data unit.</div>
                                )}
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Unit Modal */}
            {showUnitModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem'
                }}>
                    <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '2rem', position: 'relative' }}>
                        <button onClick={() => setShowUnitModal(false)} style={{
                            position: 'absolute', top: '1rem', right: '1rem', background: 'transparent',
                            border: 'none', color: 'var(--text-muted)', cursor: 'pointer'
                        }}>
                            <X size={24} />
                        </button>

                        <h2 style={{ marginBottom: '1.5rem' }}>{editingUnit ? 'Edit Unit HT' : 'Tambah Unit HT'}</h2>

                        <form onSubmit={handleSaveUnit}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label>Nama Unit</label>
                                <input type="text" name="name" required value={unitForm.name} onChange={handleUnitFormChange} />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label>Deskripsi Pendek</label>
                                <input type="text" name="description" value={unitForm.description} onChange={handleUnitFormChange} />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                <div>
                                    <label>Total Stok (Pcs)</label>
                                    <input type="number" name="total_stock" required min="0" value={unitForm.total_stock} onChange={handleUnitFormChange} />
                                </div>
                                <div>
                                    <label>Harga per 24 Jam (Rp)</label>
                                    <input type="number" name="price_per_day" required min="0" value={unitForm.price_per_day} onChange={handleUnitFormChange} />
                                </div>
                            </div>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label>Foto Produk (Upload)</label>
                                <input type="file" name="image" accept="image/*" onChange={handleUnitFormChange} />
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Rekomendasi: Resolusi 1080x1080 (Square) untuk hasil terbaik.</p>
                                {editingUnit && editingUnit.image_url && (
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                        File saat ini: {editingUnit.image_url}
                                    </p>
                                )}
                            </div>
                            <button type="submit" className="btn-solid" style={{ width: '100%' }}>Simpan Unit</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
