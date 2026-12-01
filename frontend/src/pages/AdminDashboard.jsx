import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import SEO from '../components/SEO';
import AdminAnalytics, { computeClientFallbackAnalytics, formatMoney, extractClientExtrasInfo, resolveReservationPayment } from '../components/AdminAnalytics';

const AdminDashboard = () => {
    const [secretKey, setSecretKey] = useState(sessionStorage.getItem('adminKey') || localStorage.getItem('adminKey') || '');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' | 'reservations' | 'coupons'
    
    // Rezervasyon State'leri
    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [retryingId, setRetryingId] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [resRegionFilter, setResRegionFilter] = useState('ALL');
    const [resLocationFilter, setResLocationFilter] = useState('ALL');
    const [resPaymentFilter, setResPaymentFilter] = useState('ALL'); // 'ALL' | 'payPart' | 'payFull'
    const [resExtrasFilter, setResExtrasFilter] = useState('ALL'); // 'ALL' | 'cdw' | 'no_cdw' | 'any_extras'
    const [resExcludeTest, setResExcludeTest] = useState(true);
    const [selectedDetailRez, setSelectedDetailRez] = useState(null);

    // Kupon State'leri
    const [coupons, setCoupons] = useState([]);
    const [couponLoading, setCouponLoading] = useState(false);
    const [showCouponModal, setShowCouponModal] = useState(false);
    const [selectedCouponHistory, setSelectedCouponHistory] = useState(null);
    const [newCoupon, setNewCoupon] = useState({
        code: '',
        discountType: 'percentage', // 'percentage' | 'fixed'
        discountValue: '',
        maxUsage: 1, // Varsayılan 1: Tek Seferlik
        minAmount: 0,
        expiresAt: ''
    });

    const getApiBaseUrl = () => {
        // Same base as the rest of the app (services/api.js): env URL or same-origin /api
        return (import.meta.env.VITE_API_URL || '/api').replace(/\/api\/?$/, '');
    };

    const API_BASE_URL = getApiBaseUrl();

    const getCleanTargetUrl = (path) => {
        const cleanBaseUrl = API_BASE_URL.replace(/\/+$/, '');
        return cleanBaseUrl.endsWith('/api')
            ? `${cleanBaseUrl}${path}`
            : `${cleanBaseUrl}/api${path}`;
    };

    const fetchReservations = async (keyToUse) => {
        setLoading(true);
        setError('');
        try {
            const targetUrl = getCleanTargetUrl('/admin/reservations');
            const res = await axios.get(targetUrl, {
                headers: { 'x-admin-key': keyToUse || secretKey }
            });
            if (res.data.success) {
                setReservations(res.data.reservations || []);
                setIsAuthenticated(true);
                sessionStorage.setItem('adminKey', keyToUse || secretKey);
                localStorage.removeItem('adminKey'); // Kalıcı depolamadan temizle
                // Kuponları da arka planda yükle
                fetchCoupons(keyToUse || secretKey);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Giriş başarısız. Lütfen şifreyi kontrol edin.');
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    };

    const fetchCoupons = async (keyToUse) => {
        setCouponLoading(true);
        try {
            const targetUrl = getCleanTargetUrl('/admin/coupons');
            const res = await axios.get(targetUrl, {
                headers: { 'x-admin-key': keyToUse || secretKey },
                params: { _t: Date.now() }
            });
            if (res.data.success) {
                setCoupons(res.data.coupons || []);
            }
        } catch (err) {
            console.error('Kuponlar getirilemedi:', err);
        } finally {
            setCouponLoading(false);
        }
    };

    useEffect(() => {
        if (secretKey) {
            fetchReservations(secretKey);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleLogin = (e) => {
        e.preventDefault();
        fetchReservations(secretKey);
    };

    const handleRetryTurve = async (orderId) => {
        if (!window.confirm(`${orderId} numaralı rezervasyonu Türev sistemine tekrar göndermek istiyor musunuz?`)) {
            return;
        }

        setRetryingId(orderId);
        try {
            const targetUrl = getCleanTargetUrl('/admin/retry-turve');
            const res = await axios.post(targetUrl, { orderId }, {
                headers: { 'x-admin-key': secretKey }
            });
            if (res.data.success) {
                alert(`✅ Başarılı: ${res.data.message}`);
                fetchReservations();
            }
        } catch (err) {
            alert(`❌ Hata: ${err.response?.data?.details || err.response?.data?.error || 'Türeve gönderilemedi'}`);
        } finally {
            setRetryingId(null);
        }
    };

    // Rezervasyon Silme
    const handleDeleteReservation = async (orderId) => {
        if (!window.confirm(`${orderId} numaralı rezervasyon kaydını hem panelden hem de veritabanından kalıcı olarak silmek istediğinize emin misiniz?`)) {
            return;
        }

        try {
            const targetUrl = getCleanTargetUrl(`/admin/reservations/${orderId}`);
            const res = await axios.delete(targetUrl, {
                headers: { 'x-admin-key': secretKey }
            });
            if (res.data.success) {
                alert(`✅ ${res.data.message}`);
                fetchReservations();
            }
        } catch (err) {
            alert(`❌ Hata: ${err.response?.data?.details || err.response?.data?.error || 'Rezervasyon silinemedi'}`);
        }
    };

    // Kupon Oluşturma
    const handleCreateCouponSubmit = async (e) => {
        e.preventDefault();
        try {
            const targetUrl = getCleanTargetUrl('/admin/coupons');
            const res = await axios.post(targetUrl, newCoupon, {
                headers: { 'x-admin-key': secretKey }
            });
            if (res.data.success) {
                alert(`✅ Kupon '${res.data.coupon.code}' başarıyla oluşturuldu!`);
                setShowCouponModal(false);
                setNewCoupon({
                    code: '',
                    discountType: 'percentage',
                    discountValue: '',
                    maxUsage: 1,
                    minAmount: 0,
                    expiresAt: ''
                });
                await fetchCoupons();
            }
        } catch (err) {
            alert(`❌ Hata: ${err.response?.data?.error || 'Kupon oluşturulamadı'}`);
        }
    };

    // Kupon Durum Değiştir (Aktif/Pasif)
    const handleToggleCoupon = async (code, currentActive) => {
        try {
            const targetUrl = getCleanTargetUrl(`/admin/coupons/${encodeURIComponent(code)}/toggle`);
            const res = await axios.put(targetUrl, { isActive: !currentActive }, {
                headers: { 'x-admin-key': secretKey }
            });
            if (res.data.success) {
                await fetchCoupons();
            }
        } catch (err) {
            alert(`❌ Hata: ${err.response?.data?.error || 'Durum güncellenemedi'}`);
        }
    };

    // Kupon Sil
    const handleDeleteCoupon = async (code) => {
        if (!window.confirm(`'${code}' kuponunu tamamen silmek istediğinize emin misiniz?`)) {
            return;
        }
        try {
            const targetUrl = getCleanTargetUrl(`/admin/coupons/${encodeURIComponent(code)}`);
            const res = await axios.delete(targetUrl, {
                headers: { 'x-admin-key': secretKey }
            });
            if (res.data.success) {
                setCoupons(prev => prev.filter(c => c.code !== code));
                await fetchCoupons();
            }
        } catch (err) {
            alert(`❌ Hata: ${err.response?.data?.error || 'Kupon silinemedi'}`);
        }
    };

    const resAnalyticsSnapshot = useMemo(() => {
        return computeClientFallbackAnalytics(reservations, {
            period: 'monthly',
            region: resRegionFilter,
            location: resLocationFilter,
            status: statusFilter,
            excludeTest: resExcludeTest,
            displayCurrency: 'EUR'
        });
    }, [reservations, resRegionFilter, resLocationFilter, statusFilter, resExcludeTest]);

    const filteredReservations = useMemo(() => {
        return (reservations || []).map(item => {
            const singleCalc = computeClientFallbackAnalytics([item], {
                period: 'monthly',
                region: 'ALL',
                location: 'ALL',
                status: 'ALL',
                excludeTest: false,
                displayCurrency: 'EUR'
            });
            const locMeta = singleCalc.byLocation[0] || { locationLabel: item.pickupLocationName || 'Belirtilmedi', regionId: 'other', regionLabel: 'Diğer / Belirtilmemiş', regionIcon: '📍' };
            const extrasInfo = item.extrasInfo || extractClientExtrasInfo(item);
            const payInfo = resolveReservationPayment(item);

            return {
                ...item,
                locationLabel: item.locationLabel || locMeta.locationLabel,
                regionId: item.regionId || locMeta.regionId,
                regionLabel: item.regionLabel || locMeta.regionLabel,
                regionIcon: item.regionIcon || locMeta.regionIcon,
                extrasInfo,
                hasCdw: item.hasCdw !== undefined ? Boolean(item.hasCdw) : Boolean(extrasInfo.hasCdw),
                paymentMode: item.paymentMode || payInfo.paymentMode,
                paidAmount: item.paidAmount !== undefined ? item.paidAmount : payInfo.paidAmount,
                remainingAmount: item.remainingAmount !== undefined ? item.remainingAmount : payInfo.remainingAmount,
                payPartProfit: item.payPartProfit !== undefined ? item.payPartProfit : singleCalc.summary.payPartProfit,
                displayTotalRevenue: item.displayTotalRevenue !== undefined ? item.displayTotalRevenue : singleCalc.summary.totalRevenue,
                isTest: item.isTest ?? (String(item.orderId || '').startsWith('TEST_') || Boolean(item.pendingData?.testPayload))
            };
        }).filter(item => {
            if (resExcludeTest && item.isTest) return false;

            const matchesSearch =
                (item.orderId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.externalRezId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.user?.phone || '').includes(searchTerm) ||
                (item.car?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.locationLabel || '').toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus =
                statusFilter === 'ALL' ||
                (statusFilter === 'SUCCESS' && item.status === 'SUCCESS') ||
                (statusFilter === 'TURVE_ERROR' && item.status === 'TURVE_ERROR');

            const matchesRegion = resRegionFilter === 'ALL' || item.regionId === resRegionFilter;
            const matchesLocation = resLocationFilter === 'ALL' || item.locationLabel === resLocationFilter;

            const matchesPayment =
                resPaymentFilter === 'ALL' ||
                item.paymentMode === resPaymentFilter;

            const matchesExtras =
                resExtrasFilter === 'ALL' ||
                (resExtrasFilter === 'cdw' && item.hasCdw) ||
                (resExtrasFilter === 'no_cdw' && !item.hasCdw) ||
                (resExtrasFilter === 'any_extras' && item.extrasInfo?.hasAnyExtra);

            return matchesSearch && matchesStatus && matchesRegion && matchesLocation && matchesPayment && matchesExtras;
        });
    }, [reservations, searchTerm, statusFilter, resRegionFilter, resLocationFilter, resPaymentFilter, resExtrasFilter, resExcludeTest]);

    if (!isAuthenticated) {
        return (
            <div style={{ paddingTop: '140px', paddingBottom: '80px', minHeight: '80vh', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <SEO title="Admin" noindex={true} />
                <div style={{ width: '100%', maxWidth: '400px', padding: '30px', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', backgroundColor: '#fff', fontFamily: 'sans-serif' }}>
                    <h1 style={{ textAlign: 'center', marginBottom: '20px', color: '#1e293b', fontSize: '20px' }}>🔐 Admin Girişi</h1>
                    <form onSubmit={handleLogin}>
                        <div style={{ marginBottom: '15px' }}>
                            <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px', color: '#64748b' }}>Admin Şifresi (Key):</label>
                            <input
                                type="password"
                                value={secretKey}
                                onChange={(e) => setSecretKey(e.target.value)}
                                placeholder="Giriş anahtarını yazın..."
                                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        {error && <div style={{ color: '#ef4444', fontSize: '13px', marginBottom: '15px' }}>{error}</div>}
                        <button
                            type="submit"
                            disabled={loading}
                            style={{ width: '100%', padding: '12px', backgroundColor: 'rgb(var(--brand))', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                        >
                            {loading ? 'Kontrol Ediliyor...' : 'Giriş Yap'}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: '1300px', margin: '0 auto', paddingTop: '130px', paddingBottom: '60px', paddingLeft: '20px', paddingRight: '20px', fontFamily: 'sans-serif' }}>
            <SEO title="Admin" noindex={true} />
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                <div>
                    <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>🚗 HW Rental - Yönetim Paneli</h1>
                    <p style={{ color: '#64748b', fontSize: '14px', margin: '5px 0 0 0' }}>Rezervasyon kayıtları, Türev durumu ve indirim kuponları yönetimi</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                        onClick={() => { fetchReservations(); fetchCoupons(); }}
                        style={{ padding: '8px 16px', backgroundColor: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                        🔄 Yenile
                    </button>
                    <button
                        onClick={() => {
                            sessionStorage.removeItem('adminKey');
                            localStorage.removeItem('adminKey');
                            setSecretKey('');
                            setIsAuthenticated(false);
                            setReservations([]);
                            setCoupons([]);
                        }}
                        style={{ padding: '8px 16px', backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                        🔒 Güvenli Çıkış
                    </button>
                </div>
            </div>

            {/* TAB NAVİGASYONU */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '25px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px', flexWrap: 'wrap' }}>
                <button
                    onClick={() => setActiveTab('analytics')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 'bold',
                        fontSize: '14px',
                        cursor: 'pointer',
                        backgroundColor: activeTab === 'analytics' ? '#0f172a' : '#f1f5f9',
                        color: activeTab === 'analytics' ? '#fff' : '#475569',
                        transition: 'all 0.2s'
                    }}
                >
                    📊 Gelir &amp; Kâr Analizi (Grafik &amp; Tablo)
                </button>
                <button
                    onClick={() => setActiveTab('reservations')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 'bold',
                        fontSize: '14px',
                        cursor: 'pointer',
                        backgroundColor: activeTab === 'reservations' ? 'rgb(var(--brand))' : '#f1f5f9',
                        color: activeTab === 'reservations' ? '#fff' : '#475569',
                        transition: 'all 0.2s'
                    }}
                >
                    📋 Rezervasyonlar ({reservations.length})
                </button>
                <button
                    onClick={() => setActiveTab('coupons')}
                    style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 'bold',
                        fontSize: '14px',
                        cursor: 'pointer',
                        backgroundColor: activeTab === 'coupons' ? 'rgb(var(--brand))' : '#f1f5f9',
                        color: activeTab === 'coupons' ? '#fff' : '#475569',
                        transition: 'all 0.2s'
                    }}
                >
                    🏷️ Kupon Yönetimi ({coupons.length})
                </button>
            </div>

            {/* 0. SEKME: GELİR, PAYPART KÂR & BÖLGE/LOKASYON ANALİZİ */}
            {activeTab === 'analytics' && (
                <AdminAnalytics
                    reservations={reservations}
                    secretKey={secretKey}
                    getCleanTargetUrl={getCleanTargetUrl}
                />
            )}

            {/* 1. SEKME: REZERVASYONLAR */}
            {activeTab === 'reservations' && (
                <div>
                    {/* İstatistikler */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '22px' }}>
                        <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>Filtrelenen Rezervasyon</div>
                            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#0f172a' }}>{filteredReservations.length}</div>
                        </div>
                        <div style={{ padding: '14px', backgroundColor: '#eef2ff', borderRadius: '8px', border: '1px solid #c7d2fe' }}>
                            <div style={{ fontSize: '12px', color: '#3730a3' }}>Toplam Kazanç (Ciro)</div>
                            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#312e81' }}>
                                {formatMoney(resAnalyticsSnapshot.summary.totalRevenue, 'EUR')}
                            </div>
                        </div>
                        <div style={{ padding: '14px', backgroundColor: '#ecfdf5', borderRadius: '8px', border: '1px solid #6ee7b7' }}>
                            <div style={{ fontSize: '12px', color: '#065f46', fontWeight: 'bold' }}>PayPart (Bizim Kârımız)</div>
                            <div style={{ fontSize: '20px', fontWeight: '900', color: '#047857' }}>
                                {formatMoney(resAnalyticsSnapshot.summary.payPartProfit, 'EUR')}
                            </div>
                        </div>
                        <div style={{ padding: '14px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                            <div style={{ fontSize: '12px', color: '#166534' }}>{"🟢 Türev'e Düşenler"}</div>
                            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#15803d' }}>{filteredReservations.filter(r => r.status === 'SUCCESS').length}</div>
                        </div>
                        <div style={{ padding: '14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca' }}>
                            <div style={{ fontSize: '12px', color: '#991b1b' }}>🔴 Türev Hatası</div>
                            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#dc2626' }}>{filteredReservations.filter(r => r.status === 'TURVE_ERROR').length}</div>
                        </div>
                        <div style={{ padding: '14px', backgroundColor: '#f5f3ff', borderRadius: '8px', border: '1px solid #ddd6fe' }}>
                            <div style={{ fontSize: '12px', color: '#5b21b6', fontWeight: '600' }}>💳 PayPart (Ön Ödeme)</div>
                            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#6d28d9' }}>
                                {filteredReservations.filter(r => r.paymentMode === 'payPart').length} <span style={{ fontSize: '12px', color: '#7c3aed', fontWeight: 'normal' }}>adet</span>
                            </div>
                        </div>
                        <div style={{ padding: '14px', backgroundColor: '#fdf4ff', borderRadius: '8px', border: '1px solid #f5d0fe' }}>
                            <div style={{ fontSize: '12px', color: '#86198f', fontWeight: '600' }}>💎 PayFull (Tam Ödeme)</div>
                            <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#a21caf' }}>
                                {filteredReservations.filter(r => r.paymentMode === 'payFull').length} <span style={{ fontSize: '12px', color: '#c026d3', fontWeight: 'normal' }}>adet</span>
                            </div>
                        </div>
                        <div style={{ padding: '14px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #86efac' }}>
                            <div style={{ fontSize: '12px', color: '#14532d', fontWeight: '600' }}>🛡️ CDW Koruma Oranı</div>
                            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#15803d' }}>
                                {filteredReservations.filter(r => r.hasCdw).length} <span style={{ fontSize: '13px', color: '#16a34a' }}>
                                    (%{filteredReservations.length > 0 ? Math.round((filteredReservations.filter(r => r.hasCdw).length / filteredReservations.length) * 100) : 0})
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Arama ve Filtre */}
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                            type="text"
                            placeholder="Müşteri, Tel, Rez/Order No, Lokasyon veya Araç Ara..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ flex: 1, minWidth: '220px', padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                        />
                        <select
                            value={resPaymentFilter}
                            onChange={(e) => setResPaymentFilter(e.target.value)}
                            style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff', fontWeight: '600' }}
                        >
                            <option value="ALL">Tüm Ödeme Tipleri</option>
                            <option value="payPart">💳 PayPart (Ön Ödeme)</option>
                            <option value="payFull">💎 PayFull (Tam Ödeme)</option>
                        </select>
                        <select
                            value={resExtrasFilter}
                            onChange={(e) => setResExtrasFilter(e.target.value)}
                            style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff', fontWeight: '600' }}
                        >
                            <option value="ALL">Tüm Ekstralar / CDW</option>
                            <option value="cdw">🛡️ CDW Alanlar (Tam Koruma)</option>
                            <option value="no_cdw">⚠️ CDW Almayanlar (Muafiyetli)</option>
                            <option value="any_extras">✨ Herhangi Bir Ekstra Alanlar</option>
                        </select>
                        <select
                            value={resRegionFilter}
                            onChange={(e) => { setResRegionFilter(e.target.value); setResLocationFilter('ALL'); }}
                            style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff' }}
                        >
                            <option value="ALL">Tüm Bölgeler</option>
                            {(resAnalyticsSnapshot.filters?.regions || []).map(reg => (
                                <option key={reg.id} value={reg.id}>{reg.icon} {reg.label}</option>
                            ))}
                        </select>
                        <select
                            value={resLocationFilter}
                            onChange={(e) => setResLocationFilter(e.target.value)}
                            style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff' }}
                        >
                            <option value="ALL">Tüm Lokasyonlar</option>
                            {(resAnalyticsSnapshot.filters?.locations || []).map(loc => (
                                <option key={loc.name} value={loc.name}>{loc.name}</option>
                            ))}
                        </select>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', backgroundColor: '#fff' }}
                        >
                            <option value="ALL">Tüm Durumlar</option>
                            <option value="SUCCESS">{"Sadece Başarılı (Türev'de)"}</option>
                            <option value="TURVE_ERROR">Sadece Türev Hatalı</option>
                        </select>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '6px', backgroundColor: '#fef3c7', border: '1px solid #fde68a', fontSize: '12px', fontWeight: '600', color: '#78350f', cursor: 'pointer' }}>
                            <input
                                type="checkbox"
                                checked={resExcludeTest}
                                onChange={(e) => setResExcludeTest(e.target.checked)}
                            />
                            <span>Test kayıtlarını gizle</span>
                        </label>
                    </div>

                    {/* Tablo */}
                    <div style={{ overflowX: 'auto', backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                    <th style={{ padding: '12px' }}>Sipariş / Rez No</th>
                                    <th style={{ padding: '12px' }}>Durum</th>
                                    <th style={{ padding: '12px' }}>Müşteri Bilgisi</th>
                                    <th style={{ padding: '12px' }}>Araç &amp; Tarih</th>
                                    <th style={{ padding: '12px' }}>Bölge &amp; Lokasyon</th>
                                    <th style={{ padding: '12px' }}>Ödeme Türü</th>
                                    <th style={{ padding: '12px' }}>Ek Özellikler &amp; CDW</th>
                                    <th style={{ padding: '12px' }}>Ciro &amp; PayPart Kâr</th>
                                    <th style={{ padding: '12px' }}>İşlem</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredReservations.length === 0 ? (
                                    <tr>
                                        <td colSpan="9" style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>
                                            {loading ? 'Yükleniyor...' : 'Kayıt bulunamadı.'}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredReservations.map((item) => (
                                        <tr key={item.orderId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                <div style={{ fontWeight: 'bold', color: '#0f172a' }}>{item.orderId}</div>
                                                {item.externalRezId && (
                                                    <div style={{ fontSize: '11px', color: '#059669', marginTop: '2px' }}>Türev Rez: <b>{item.externalRezId}</b></div>
                                                )}
                                                <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '4px' }}>{new Date(item.createdAt).toLocaleString('tr-TR')}</div>
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                {item.status === 'SUCCESS' && item.externalRezId ? (
                                                    <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 'bold', fontSize: '11px' }}>
                                                        🟢 Türev Onaylı
                                                    </span>
                                                ) : (
                                                    <div>
                                                        <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#b91c1c', fontWeight: 'bold', fontSize: '11px' }}>
                                                            🔴 Türev Düşmedi
                                                        </span>
                                                        {item.errorMessage && (
                                                             <div style={{ fontSize: '10px', color: '#ef4444', marginTop: '4px', maxWidth: '150px' }}>{item.errorMessage}</div>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                <div style={{ fontWeight: '600', color: '#1e293b' }}>{item.user?.name || '-'}</div>
                                                <div style={{ color: '#64748b' }}>{item.user?.phone || '-'}</div>
                                                <div style={{ color: '#94a3b8', fontSize: '11px' }}>{item.user?.email || '-'}</div>
                                                {(item.flightNumber || item.pendingData?.flightNumber) && (
                                                    <div style={{ fontSize: '11px', color: '#0284c7', marginTop: '3px' }}>
                                                        ✈️ Uçuş: <b>{item.flightNumber || item.pendingData?.flightNumber}</b>
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                <div style={{ fontWeight: '600', color: '#1e293b' }}>{item.car?.name}</div>
                                                <div style={{ fontSize: '11px', color: '#64748b' }}>{item.car?.group}</div>
                                                <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                                                    <div><b>Alış:</b> {item.pickupDate} ({item.pickupTime})</div>
                                                    <div><b>İade:</b> {item.dropoffDate} ({item.dropoffTime})</div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', marginBottom: '2px' }}>
                                                    {item.regionIcon} {item.regionLabel}
                                                </div>
                                                <div><b>Alış:</b> {item.locationLabel || item.pickupLocationName}</div>
                                                <div style={{ fontSize: '11px', color: '#64748b' }}><b>İade:</b> {item.dropoffLocationName}</div>
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                {item.paymentMode === 'payPart' ? (
                                                    <div>
                                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#f5f3ff', color: '#5b21b6', fontWeight: 'bold', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px', border: '1px solid #ddd6fe' }}>
                                                            💳 PayPart (Ön Ödeme)
                                                        </span>
                                                        <div style={{ fontSize: '11px', color: '#047857', marginTop: '4px', fontWeight: '600' }}>
                                                            Ödenen: {item.paidAmount} {item.currency}
                                                        </div>
                                                        <div style={{ fontSize: '11px', color: '#b45309', marginTop: '2px', fontWeight: '600' }}>
                                                            Ofiste Kalan: {item.remainingAmount} {item.currency}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#fdf4ff', color: '#86198f', fontWeight: 'bold', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px', border: '1px solid #f5d0fe' }}>
                                                            💎 PayFull (Tam Ödeme)
                                                        </span>
                                                        <div style={{ fontSize: '11px', color: '#059669', marginTop: '4px', fontWeight: '600' }}>
                                                            Tamamı Ödendi: {item.totalPrice} {item.currency}
                                                        </div>
                                                        <div style={{ fontSize: '10px', color: '#64748b', marginTop: '2px' }}>
                                                            Ofiste Ödeme: Yok (0 {item.currency})
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                {/* CDW Durumu */}
                                                <div style={{ marginBottom: '5px' }}>
                                                    {item.hasCdw ? (
                                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 'bold', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px', border: '1px solid #86efac' }}>
                                                            🛡️ CDW ALINDI
                                                        </span>
                                                    ) : (
                                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#991b1b', fontWeight: 'bold', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px', border: '1px solid #fecaca' }}>
                                                            ⚠️ CDW YOK (Muafiyetli)
                                                        </span>
                                                    )}
                                                </div>
                                                {/* Diğer Seçili Ekstralar */}
                                                {item.extrasInfo?.activeExtras?.filter(e => !e.isCdw).length > 0 ? (
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                                                        {item.extrasInfo.activeExtras.filter(e => !e.isCdw).map((extra, idx) => (
                                                            <span
                                                                key={idx}
                                                                style={{
                                                                    padding: '2px 6px',
                                                                    borderRadius: '4px',
                                                                    backgroundColor: '#f1f5f9',
                                                                    color: '#334155',
                                                                    fontSize: '10px',
                                                                    border: '1px solid #e2e8f0',
                                                                    display: 'inline-flex',
                                                                    alignItems: 'center',
                                                                    gap: '2px'
                                                                }}
                                                            >
                                                                {extra.icon} {extra.label}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>Diğer ekstra yok</div>
                                                )}
                                                {item.extrasInfo?.totalExtrasPrice > 0 && (
                                                    <div style={{ fontSize: '11px', color: '#0369a1', marginTop: '4px', fontWeight: '600' }}>
                                                        Ekstra Toplamı: +{item.extrasInfo.totalExtrasPrice} {item.currency}
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top', fontWeight: 'bold', color: '#0f172a' }}>
                                                <div>Ciro: {item.totalPrice} {item.currency}</div>
                                                <div style={{ fontSize: '12px', color: '#047857', marginTop: '3px', backgroundColor: '#ecfdf5', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', border: '1px solid #a7f3d0' }}>
                                                    PayPart Kâr: {formatMoney(item.payPartProfit, 'EUR')}
                                                </div>
                                                {(item.appliedCoupon || item.pendingData?.couponCode) && (
                                                    <div style={{ fontSize: '11px', color: '#16a34a', marginTop: '3px', fontWeight: 'normal' }}>
                                                        🏷️ Kupon: <b>{item.appliedCoupon?.code || item.pendingData?.couponCode}</b>
                                                        {item.appliedCoupon?.discountAmount && (
                                                             <span> (-{item.appliedCoupon.discountAmount} {item.currency})</span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ padding: '12px', verticalAlign: 'top' }}>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                    <button
                                                        onClick={() => setSelectedDetailRez(item)}
                                                        style={{
                                                            padding: '6px 10px',
                                                            backgroundColor: '#2563eb',
                                                            color: '#fff',
                                                            border: 'none',
                                                            borderRadius: '4px',
                                                            fontSize: '11px',
                                                            fontWeight: 'bold',
                                                            cursor: 'pointer',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '4px'
                                                        }}
                                                    >
                                                        🔍 Detay Gör
                                                    </button>
                                                    {(!item.externalRezId || item.status === 'TURVE_ERROR') && (
                                                        <button
                                                            onClick={() => handleRetryTurve(item.orderId)}
                                                            disabled={retryingId === item.orderId}
                                                            style={{
                                                                padding: '6px 10px',
                                                                backgroundColor: '#ea580c',
                                                                color: '#fff',
                                                                border: 'none',
                                                                borderRadius: '4px',
                                                                fontSize: '11px',
                                                                fontWeight: 'bold',
                                                                cursor: retryingId === item.orderId ? 'not-allowed' : 'pointer'
                                                            }}
                                                        >
                                                            {retryingId === item.orderId ? 'Aktarılıyor...' : '🚀 Türev\'e Gönder'}
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleDeleteReservation(item.orderId)}
                                                        style={{
                                                            padding: '6px 10px',
                                                            backgroundColor: '#fee2e2',
                                                            color: '#dc2626',
                                                            border: '1px solid #fecaca',
                                                            borderRadius: '4px',
                                                            fontSize: '11px',
                                                            fontWeight: 'bold',
                                                            cursor: 'pointer',
                                                            transition: 'all 0.2s'
                                                        }}
                                                        title="Rezervasyon kaydını sil"
                                                    >
                                                        🗑️ Sil
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* 2. SEKME: KUPON YÖNETİMİ */}
            {activeTab === 'coupons' && (
                <div>
                    {/* Kupon İstatistikleri */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '25px' }}>
                        <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '13px', color: '#64748b' }}>Toplam Kupon</div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a' }}>{coupons.length}</div>
                        </div>
                        <div style={{ padding: '15px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                            <div style={{ fontSize: '13px', color: '#166534' }}>🟢 Aktif Kuponlar</div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#15803d' }}>
                                {coupons.filter(c => c.isActive && c.usedCount < c.maxUsage).length}
                            </div>
                        </div>
                        <div style={{ padding: '15px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca' }}>
                            <div style={{ fontSize: '13px', color: '#991b1b' }}>🔴 Tükendi / Pasif</div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#dc2626' }}>
                                {coupons.filter(c => !c.isActive || c.usedCount >= c.maxUsage).length}
                            </div>
                        </div>
                    </div>

                    {/* Kupon Ekleme Butonu */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>🏷️ Tanımlı İndirim Kuponları</h2>
                        <button
                            onClick={() => setShowCouponModal(true)}
                            style={{
                                padding: '10px 18px',
                                backgroundColor: '#10b981',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '6px',
                                fontWeight: 'bold',
                                fontSize: '14px',
                                cursor: 'pointer'
                            }}
                        >
                            ➕ Yeni Kupon Tanımla
                        </button>
                    </div>

                    {/* Kuponlar Tablosu */}
                    <div style={{ overflowX: 'auto', backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                    <th style={{ padding: '12px' }}>Kupon Kodu</th>
                                    <th style={{ padding: '12px' }}>İndirim Miktarı</th>
                                    <th style={{ padding: '12px' }}>Kullanım Durumu</th>
                                    <th style={{ padding: '12px' }}>Min. Tutar</th>
                                    <th style={{ padding: '12px' }}>Son Kullanma</th>
                                    <th style={{ padding: '12px' }}>Durum</th>
                                    <th style={{ padding: '12px' }}>İşlemler</th>
                                </tr>
                            </thead>
                            <tbody>
                                {coupons.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>
                                            {couponLoading ? 'Yükleniyor...' : 'Henüz tanımlanmış bir kupon yok. Yeni kupon ekleyebilirsiniz.'}
                                        </td>
                                    </tr>
                                ) : (
                                    coupons.map((coupon) => {
                                        const isExhausted = coupon.usedCount >= coupon.maxUsage;
                                        const isSingleUse = coupon.maxUsage === 1;

                                        return (
                                            <tr key={coupon.code} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                <td style={{ padding: '12px', fontWeight: 'bold', color: '#0f172a' }}>
                                                    <span style={{ backgroundColor: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', letterSpacing: '0.5px' }}>
                                                        {coupon.code}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '12px', fontWeight: 'bold', color: '#059669' }}>
                                                    {coupon.discountType === 'percentage' ? `%${coupon.discountValue} İndirim` : `${coupon.discountValue} EUR İndirim`}
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    <div>
                                                        <b>{coupon.usedCount}</b> / {coupon.maxUsage}
                                                        {isSingleUse && <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '6px' }}>(Tek Seferlik)</span>}
                                                    </div>
                                                    {coupon.usageHistory && coupon.usageHistory.length > 0 && (
                                                        <button
                                                            onClick={() => setSelectedCouponHistory(coupon)}
                                                            style={{ fontSize: '11px', color: '#3b82f6', background: 'none', border: 'none', padding: 0, textDecoration: 'underline', cursor: 'pointer', marginTop: '3px' }}
                                                        >
                                                            Kullanım Geçmişi ({coupon.usageHistory.length})
                                                        </button>
                                                    )}
                                                </td>
                                                <td style={{ padding: '12px', color: '#64748b' }}>
                                                    {coupon.minAmount > 0 ? `${coupon.minAmount} EUR` : 'Limitsiz'}
                                                </td>
                                                <td style={{ padding: '12px', color: '#64748b' }}>
                                                    {coupon.expiresAt ? new Date(coupon.expiresAt).toLocaleDateString('tr-TR') : 'Süresiz'}
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    {isExhausted ? (
                                                        <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#b91c1c', fontWeight: 'bold', fontSize: '11px' }}>
                                                            🔴 Tükendi
                                                        </span>
                                                    ) : coupon.isActive ? (
                                                        <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 'bold', fontSize: '11px' }}>
                                                            🟢 Aktif
                                                        </span>
                                                    ) : (
                                                        <span style={{ padding: '4px 8px', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#64748b', fontWeight: 'bold', fontSize: '11px' }}>
                                                            ⚪ Pasif
                                                        </span>
                                                    )}
                                                </td>
                                                <td style={{ padding: '12px' }}>
                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                        <button
                                                            onClick={() => handleToggleCoupon(coupon.code, coupon.isActive)}
                                                            disabled={isExhausted}
                                                            style={{
                                                                padding: '5px 10px',
                                                                backgroundColor: coupon.isActive ? '#e2e8f0' : '#10b981',
                                                                color: coupon.isActive ? '#475569' : '#fff',
                                                                border: 'none',
                                                                borderRadius: '4px',
                                                                fontSize: '11px',
                                                                cursor: isExhausted ? 'not-allowed' : 'pointer'
                                                            }}
                                                        >
                                                            {coupon.isActive ? 'Pasife Al' : 'Aktif Et'}
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteCoupon(coupon.code)}
                                                            style={{
                                                                padding: '5px 10px',
                                                                backgroundColor: '#fee2e2',
                                                                color: '#dc2626',
                                                                border: 'none',
                                                                borderRadius: '4px',
                                                                fontSize: '11px',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            Sil
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* YENİ KUPON OLUŞTURMA MODALI */}
            {showCouponModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '15px' }}>
                    <div style={{ width: '100%', maxWidth: '480px', backgroundColor: '#fff', borderRadius: '12px', padding: '25px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>➕ Yeni İndirim Kuponu Tanımla</h3>
                            <button onClick={() => setShowCouponModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#94a3b8' }}>✕</button>
                        </div>
                        <form onSubmit={handleCreateCouponSubmit}>
                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#475569', marginBottom: '5px' }}>Kupon Kodu:</label>
                                <input
                                    type="text"
                                    placeholder="Örn: YAZ2026, OZEL50"
                                    value={newCoupon.code}
                                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                                    style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', textTransform: 'uppercase', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#475569', marginBottom: '5px' }}>İndirim Türü:</label>
                                    <select
                                        value={newCoupon.discountType}
                                        onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', backgroundColor: '#fff' }}
                                    >
                                        <option value="percentage">Yüzde (%)</option>
                                        <option value="fixed">Sabit Tutar (EUR)</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#475569', marginBottom: '5px' }}>
                                        {newCoupon.discountType === 'percentage' ? 'İndirim Oranı (%):' : 'İndirim Tutarı (EUR):'}
                                    </label>
                                    <input
                                        type="number"
                                        placeholder={newCoupon.discountType === 'percentage' ? 'Örn: 10' : 'Örn: 25'}
                                        min="1"
                                        max={newCoupon.discountType === 'percentage' ? '100' : '99999'}
                                        value={newCoupon.discountValue}
                                        onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                                        required
                                    />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#475569', marginBottom: '5px' }}>
                                        Kullanım Limiti:
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={newCoupon.maxUsage}
                                        onChange={(e) => setNewCoupon({ ...newCoupon, maxUsage: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                                        required
                                    />
                                    <small style={{ color: '#64748b', fontSize: '11px', display: 'block', marginTop: '3px' }}>1 = Tek Seferlik Kullanım</small>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#475569', marginBottom: '5px' }}>
                                        Min. Rezervasyon Tutarı:
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="0 = Limitsiz"
                                        value={newCoupon.minAmount}
                                        onChange={(e) => setNewCoupon({ ...newCoupon, minAmount: e.target.value })}
                                        style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                                    />
                                    <small style={{ color: '#64748b', fontSize: '11px', display: 'block', marginTop: '3px' }}>EUR cinsinden</small>
                                </div>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#475569', marginBottom: '5px' }}>Son Kullanma Tarihi (Opsiyonel):</label>
                                <input
                                    type="date"
                                    value={newCoupon.expiresAt}
                                    onChange={(e) => setNewCoupon({ ...newCoupon, expiresAt: e.target.value })}
                                    style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowCouponModal(false)}
                                    style={{ flex: 1, padding: '11px', backgroundColor: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                                >
                                    İptal
                                </button>
                                <button
                                    type="submit"
                                    style={{ flex: 1, padding: '11px', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                                >
                                    Kuponu Kaydet
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* KUPON KULLANIM GEÇMİŞİ MODALI */}
            {selectedCouponHistory && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '15px' }}>
                    <div style={{ width: '100%', maxWidth: '550px', backgroundColor: '#fff', borderRadius: '12px', padding: '25px', maxHeight: '80vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <h3 style={{ margin: 0, fontSize: '17px', color: '#0f172a' }}>
                                🏷️ &apos;{selectedCouponHistory.code}&apos; Kullanım Geçmişi
                            </h3>
                            <button onClick={() => setSelectedCouponHistory(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#94a3b8' }}>✕</button>
                        </div>
                        {selectedCouponHistory.usageHistory && selectedCouponHistory.usageHistory.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {selectedCouponHistory.usageHistory.map((item, idx) => (
                                    <div key={idx} style={{ padding: '12px', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginBottom: '4px' }}>
                                            <span>Sipariş: {item.orderId || '-'}</span>
                                            <span style={{ color: '#059669' }}>-{item.discountAmount} EUR İndirim</span>
                                        </div>
                                        <div style={{ color: '#475569' }}>Müşteri: {item.customerName || '-'} ({item.customerEmail || '-'})</div>
                                        <div style={{ color: '#94a3b8', fontSize: '11px', marginTop: '4px' }}>Tarih: {new Date(item.usedAt).toLocaleString('tr-TR')}</div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p style={{ color: '#64748b', fontSize: '13px' }}>Bu kupon henüz hiç kullanılmamış.</p>
                        )}
                    </div>
                </div>
            )}

            {/* REZERVASYON DETAY & EKSTRA / CDW MODALI */}
            {selectedDetailRez && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
                    <div style={{ width: '100%', maxWidth: '720px', backgroundColor: '#fff', borderRadius: '14px', padding: '24px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.1)' }}>
                        {/* Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '18px' }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                                        📋 Rezervasyon #{selectedDetailRez.orderId}
                                    </h3>
                                    {selectedDetailRez.paymentMode === 'payPart' ? (
                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#f5f3ff', color: '#6d28d9', fontWeight: 'bold', fontSize: '11px', border: '1px solid #ddd6fe' }}>
                                            💳 PayPart (Ön Ödeme)
                                        </span>
                                    ) : (
                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#fdf4ff', color: '#a21caf', fontWeight: 'bold', fontSize: '11px', border: '1px solid #f5d0fe' }}>
                                            💎 PayFull (Tam Ödeme)
                                        </span>
                                    )}
                                    {selectedDetailRez.hasCdw ? (
                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#dcfce7', color: '#15803d', fontWeight: 'bold', fontSize: '11px', border: '1px solid #86efac' }}>
                                            🛡️ CDW ALINDI
                                        </span>
                                    ) : (
                                        <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#991b1b', fontWeight: 'bold', fontSize: '11px', border: '1px solid #fecaca' }}>
                                            ⚠️ CDW YOK
                                        </span>
                                    )}
                                </div>
                                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                                    Oluşturulma: {new Date(selectedDetailRez.createdAt).toLocaleString('tr-TR')}
                                    {selectedDetailRez.externalRezId && (
                                        <span style={{ marginLeft: '10px', color: '#059669', fontWeight: 'bold' }}>
                                            Türev Rez: {selectedDetailRez.externalRezId}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedDetailRez(null)}
                                style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', fontSize: '16px', cursor: 'pointer', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                ✕
                            </button>
                        </div>

                        {/* Durum Bildirimi */}
                        <div style={{ marginBottom: '16px' }}>
                            {selectedDetailRez.status === 'SUCCESS' && selectedDetailRez.externalRezId ? (
                                <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#dcfce7', border: '1px solid #bbf7d0', color: '#166534', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span>🟢</span>
                                    <div>
                                        <b>Türev Sistemine Başarıyla Aktarıldı.</b> Türev Rezervasyon No: <b>{selectedDetailRez.externalRezId}</b>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '13px' }}>
                                    <div style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <span>🔴</span> Türev Sistemine Henüz Düşmedi / Hata Aldı
                                    </div>
                                    {selectedDetailRez.errorMessage && (
                                        <div style={{ marginTop: '4px', fontSize: '12px', color: '#b91c1c' }}>
                                            Hata Mesajı: {selectedDetailRez.errorMessage}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Bilgi Kartları Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                            {/* 1. Müşteri Bilgileri */}
                            <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
                                <div style={{ fontWeight: 'bold', color: '#1e293b', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    👤 Müşteri Bilgileri
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '4px' }}>
                                    <span style={{ color: '#64748b' }}>Ad Soyad:</span>
                                    <span style={{ fontWeight: '600', color: '#0f172a' }}>{selectedDetailRez.user?.name || '-'}</span>
                                    <span style={{ color: '#64748b' }}>Telefon:</span>
                                    <span style={{ fontWeight: '600', color: '#0f172a' }}>{selectedDetailRez.user?.phone || '-'}</span>
                                    <span style={{ color: '#64748b' }}>E-Posta:</span>
                                    <span style={{ color: '#0f172a' }}>{selectedDetailRez.user?.email || '-'}</span>
                                    <span style={{ color: '#64748b' }}>Uçuş No:</span>
                                    <span style={{ color: '#0284c7', fontWeight: 'bold' }}>
                                        {selectedDetailRez.flightNumber || selectedDetailRez.pendingData?.flightNumber || 'Belirtilmedi'}
                                    </span>
                                </div>
                            </div>

                            {/* 2. Araç & Kiralama Bilgileri */}
                            <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
                                <div style={{ fontWeight: 'bold', color: '#1e293b', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    🚗 Araç &amp; Kiralama Süresi
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: '4px' }}>
                                    <span style={{ color: '#64748b' }}>Araç:</span>
                                    <span style={{ fontWeight: '700', color: '#0f172a' }}>{selectedDetailRez.car?.name}</span>
                                    <span style={{ color: '#64748b' }}>Segment:</span>
                                    <span style={{ color: '#475569' }}>{selectedDetailRez.car?.group || '-'}</span>
                                    <span style={{ color: '#64748b' }}>Alış:</span>
                                    <span style={{ color: '#0f172a' }}>
                                        {selectedDetailRez.pickupDate} ({selectedDetailRez.pickupTime})
                                    </span>
                                    <span style={{ color: '#64748b' }}>İade:</span>
                                    <span style={{ color: '#0f172a' }}>
                                        {selectedDetailRez.dropoffDate} ({selectedDetailRez.dropoffTime})
                                    </span>
                                    <span style={{ color: '#64748b' }}>Süre:</span>
                                    <span style={{ color: '#0f172a', fontWeight: 'bold' }}>
                                        {selectedDetailRez.extrasInfo?.days || 1} Gün
                                    </span>
                                    <span style={{ color: '#64748b' }}>Alış Ofisi:</span>
                                    <span style={{ color: '#0f172a' }}>{selectedDetailRez.locationLabel || selectedDetailRez.pickupLocationName}</span>
                                    <span style={{ color: '#64748b' }}>İade Ofisi:</span>
                                    <span style={{ color: '#0f172a' }}>{selectedDetailRez.dropoffLocationName}</span>
                                </div>
                            </div>
                        </div>

                        {/* 3. Ödeme & Finansal Döküm */}
                        <div style={{ padding: '16px', backgroundColor: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0', marginBottom: '16px', fontSize: '13px' }}>
                            <div style={{ fontWeight: 'bold', color: '#14532d', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>💳 Ödeme &amp; Kazanç Dökümü</span>
                                {selectedDetailRez.paymentMode === 'payPart' ? (
                                    <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#e0e7ff', color: '#3730a3', fontWeight: 'bold', fontSize: '11px' }}>
                                        PayPart (Ön Ödeme Modeli)
                                    </span>
                                ) : (
                                    <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#fae8ff', color: '#86198f', fontWeight: 'bold', fontSize: '11px' }}>
                                        PayFull (Tamamı Peşin Ödendi)
                                    </span>
                                )}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                                <div style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #dcfce7' }}>
                                    <div style={{ fontSize: '11px', color: '#64748b' }}>Toplam Ciro</div>
                                    <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a', marginTop: '2px' }}>
                                        {selectedDetailRez.totalPrice} {selectedDetailRez.currency}
                                    </div>
                                </div>
                                <div style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #dcfce7' }}>
                                    <div style={{ fontSize: '11px', color: '#047857', fontWeight: '600' }}>Sitede Çekilen (Ödenen)</div>
                                    <div style={{ fontSize: '16px', fontWeight: '900', color: '#047857', marginTop: '2px' }}>
                                        {selectedDetailRez.paidAmount} {selectedDetailRez.currency}
                                    </div>
                                </div>
                                <div style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #dcfce7' }}>
                                    <div style={{ fontSize: '11px', color: '#b45309', fontWeight: '600' }}>Ofiste Kalan Ödeme</div>
                                    <div style={{ fontSize: '16px', fontWeight: '900', color: '#b45309', marginTop: '2px' }}>
                                        {selectedDetailRez.remainingAmount} {selectedDetailRez.currency}
                                    </div>
                                </div>
                                <div style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #dcfce7' }}>
                                    <div style={{ fontSize: '11px', color: '#0369a1', fontWeight: '600' }}>PayPart Net Kârımız</div>
                                    <div style={{ fontSize: '16px', fontWeight: '900', color: '#0284c7', marginTop: '2px' }}>
                                        {formatMoney(selectedDetailRez.payPartProfit, 'EUR')}
                                    </div>
                                </div>
                            </div>

                            {(selectedDetailRez.appliedCoupon || selectedDetailRez.pendingData?.couponCode) && (
                                <div style={{ marginTop: '10px', padding: '8px 12px', backgroundColor: '#fff', borderRadius: '6px', border: '1px dashed #86efac', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span>🏷️ Kullanılan İndirim Kuponu: <b>{selectedDetailRez.appliedCoupon?.code || selectedDetailRez.pendingData?.couponCode}</b></span>
                                    {selectedDetailRez.appliedCoupon?.discountAmount && (
                                        <span style={{ color: '#15803d', fontWeight: 'bold' }}>-{selectedDetailRez.appliedCoupon.discountAmount} {selectedDetailRez.currency}</span>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* 4. Ek Özellikler & CDW Güvence Durumu */}
                        <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px', fontSize: '13px' }}>
                            <div style={{ fontWeight: 'bold', color: '#1e293b', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>🛡️ Güvence (CDW) &amp; Ek Hizmetler</span>
                                <span style={{ fontSize: '12px', color: '#64748b' }}>
                                    Toplam Ekstra Tutarı: <b>+{selectedDetailRez.extrasInfo?.totalExtrasPrice || 0} {selectedDetailRez.currency}</b>
                                </span>
                            </div>

                            {/* CDW Vurgusu */}
                            {selectedDetailRez.hasCdw ? (
                                <div style={{ padding: '12px 14px', borderRadius: '8px', backgroundColor: '#dcfce7', border: '1px solid #86efac', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '20px' }}>🛡️</span>
                                        <div>
                                            <div style={{ fontWeight: 'bold', color: '#14532d' }}>Tam Güvence Paketi (CDW) Satın Alındı</div>
                                            <div style={{ fontSize: '11px', color: '#15803d' }}>Müşteri kaza ve hasarlara karşı 0 muafiyet güvencesi seçti.</div>
                                        </div>
                                    </div>
                                    <span style={{ padding: '4px 10px', borderRadius: '4px', backgroundColor: '#15803d', color: '#fff', fontWeight: 'bold', fontSize: '11px' }}>
                                        Aktif &amp; Koruma Altında
                                    </span>
                                </div>
                            ) : (
                                <div style={{ padding: '12px 14px', borderRadius: '8px', backgroundColor: '#fef3c7', border: '1px solid #fde68a', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '20px' }}>⚠️</span>
                                        <div>
                                            <div style={{ fontWeight: 'bold', color: '#78350f' }}>CDW (Tam Güvence) Satın Alınmadı</div>
                                            <div style={{ fontSize: '11px', color: '#92400e' }}>Standart kiralama - Teslimatta ofis muafiyet/depozito prosedürü uygulanır.</div>
                                        </div>
                                    </div>
                                    <span style={{ padding: '4px 10px', borderRadius: '4px', backgroundColor: '#b45309', color: '#fff', fontWeight: 'bold', fontSize: '11px' }}>
                                        Muafiyetli
                                    </span>
                                </div>
                            )}

                            {/* Seçilen Ekstralar Listesi */}
                            {selectedDetailRez.extrasInfo?.activeExtras && selectedDetailRez.extrasInfo.activeExtras.length > 0 ? (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', backgroundColor: '#fff', borderRadius: '6px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                                        <thead>
                                            <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                                                <th style={{ padding: '8px 10px' }}>Ekstra Hizmet</th>
                                                <th style={{ padding: '8px 10px' }}>Günlük Ücret</th>
                                                <th style={{ padding: '8px 10px' }}>Gün</th>
                                                <th style={{ padding: '8px 10px', textAlign: 'right' }}>Toplam Tutar</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedDetailRez.extrasInfo.activeExtras.map((extra, idx) => (
                                                <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                    <td style={{ padding: '8px 10px', fontWeight: extra.isCdw ? 'bold' : 'normal', color: extra.isCdw ? '#15803d' : '#1e293b' }}>
                                                        {extra.icon} {extra.label}
                                                    </td>
                                                    <td style={{ padding: '8px 10px', color: '#64748b' }}>
                                                        {extra.pricePerDay > 0 ? `${extra.pricePerDay} ${selectedDetailRez.currency}/gün` : 'Dahil'}
                                                    </td>
                                                    <td style={{ padding: '8px 10px', color: '#64748b' }}>
                                                        {selectedDetailRez.extrasInfo.days || 1}
                                                    </td>
                                                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 'bold', color: '#0f172a' }}>
                                                        {extra.totalPrice > 0 ? `${extra.totalPrice} ${selectedDetailRez.currency}` : 'Ücretsiz'}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div style={{ color: '#64748b', fontSize: '12px', fontStyle: 'italic', padding: '6px 0' }}>
                                    Bu rezervasyonda ek hizmet satın alınmamış.
                                </div>
                            )}
                        </div>

                        {/* Teknik JSON İnceleme (Açılır Kapanır) */}
                        <details style={{ marginBottom: '18px', backgroundColor: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}>
                            <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: '#475569' }}>
                                ⚙️ Ham Rezervasyon Verisi (Teknik JSON İncele)
                            </summary>
                            <pre style={{ marginTop: '10px', padding: '10px', backgroundColor: '#0f172a', color: '#e2e8f0', borderRadius: '6px', overflowX: 'auto', maxHeight: '200px', fontSize: '11px', lineHeight: '1.4' }}>
                                {JSON.stringify(selectedDetailRez, null, 2)}
                            </pre>
                        </details>

                        {/* Modal Footer Butonları */}
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', borderTop: '1px solid #e2e8f0', paddingTop: '14px' }}>
                            {(!selectedDetailRez.externalRezId || selectedDetailRez.status === 'TURVE_ERROR') && (
                                <button
                                    onClick={() => {
                                        handleRetryTurve(selectedDetailRez.orderId);
                                        setSelectedDetailRez(null);
                                    }}
                                    style={{
                                        padding: '10px 18px',
                                        backgroundColor: '#ea580c',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '6px',
                                        fontWeight: 'bold',
                                        fontSize: '13px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    🚀 Türev&apos;e Yeniden Gönder
                                </button>
                            )}
                            <button
                                onClick={() => setSelectedDetailRez(null)}
                                style={{
                                    padding: '10px 20px',
                                    backgroundColor: '#0f172a',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontWeight: 'bold',
                                    fontSize: '13px',
                                    cursor: 'pointer'
                                }}
                            >
                                Kapat
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
