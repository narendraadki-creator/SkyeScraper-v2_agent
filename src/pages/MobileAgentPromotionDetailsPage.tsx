import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RoleBasedBottomNavigation } from '../components/mobile/RoleBasedBottomNavigation';
import { ArrowLeft, Share2 } from 'lucide-react';
import { promotionService } from '../services/promotionService';
import type { Promotion } from '../types/promotion';

export const MobileAgentPromotionDetailsPage: React.FC = () => {
  const navigate = useNavigate();
  const { promotionId } = useParams();
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!promotionId) return;
      try {
        setLoading(true);
        setError(null);
        const p = await promotionService.getPromotion(promotionId);
        setPromotion(p);
      } catch (e: any) {
        console.error('Failed to load promotion:', e);
        setError(e?.message || 'Failed to load promotion');
      } finally {
        setLoading(false);
      }
    })();
  }, [promotionId]);

  const handleShare = async () => {
    if (!promotion) return;
    const shareText = `${promotion.title}\n${promotion.description || ''}`.trim();
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: promotion.title, text: shareText, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        alert('Promotion link copied to clipboard');
      }
    } catch {}
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#F5F5F5',
      paddingBottom: '80px',
      fontFamily: 'Montserrat, sans-serif'
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #016A5D 0%, #014D43 100%)',
        padding: '20px',
        color: 'white',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button
            onClick={() => navigate(-1)}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              borderRadius: '8px',
              padding: '8px',
              marginRight: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ArrowLeft size={20} color="white" />
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
            <div>
              <h1 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Promotion Details</h1>
              <p style={{ fontSize: '12px', margin: '4px 0 0 0', opacity: 0.9 }}>{promotion?.project?.name || 'All Properties'}</p>
            </div>
            <button onClick={handleShare} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 8, padding: 8 }}>
              <Share2 size={18} color="white" />
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: 20 }}>
        {loading && (
          <div style={{ background: 'white', borderRadius: 12, padding: 24, border: '1px solid rgba(1,106,93,0.1)' }}>
            <p style={{ margin: 0, color: '#6B7280' }}>Loading...</p>
          </div>
        )}

        {error && !loading && (
          <div style={{ background: 'white', borderRadius: 12, padding: 24, border: '1px solid rgba(239,68,68,0.2)' }}>
            <p style={{ margin: 0, color: '#EF4444' }}>{error}</p>
          </div>
        )}

        {!loading && !error && promotion && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ background: 'white', borderRadius: 12, padding: 16, border: '1px solid rgba(1,106,93,0.1)' }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#111827' }}>{promotion.title}</div>
              {promotion.description && (
                <div style={{ marginTop: 8, fontSize: 14, color: '#374151' }}>{promotion.description}</div>
              )}
              <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {promotion.discount_percentage != null && (
                  <span style={{ fontSize: 12, color: '#016A5D', background: 'rgba(1,106,93,0.08)', padding: '6px 10px', borderRadius: 9999 }}>
                    {promotion.discount_percentage}% OFF
                  </span>
                )}
                <span style={{ fontSize: 12, color: '#6B7280' }}>Valid {promotion.start_date} - {promotion.end_date}</span>
              </div>
            </div>

            {promotion.terms_conditions && (
              <div style={{ background: 'white', borderRadius: 12, padding: 16, border: '1px solid rgba(1,106,93,0.1)' }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Terms & Conditions</div>
                <div style={{ fontSize: 13, color: '#374151', whiteSpace: 'pre-wrap' }}>{promotion.terms_conditions}</div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 12 }}>
              <button style={{ flex: 1, background: '#016A5D', color: 'white', border: 'none', borderRadius: 8, padding: '12px 16px' }} onClick={handleShare}>Share</button>
              <button style={{ flex: 1, background: 'white', color: '#016A5D', border: '1px solid #016A5D', borderRadius: 8, padding: '12px 16px' }} onClick={() => navigate(-1)}>Back</button>
            </div>
          </div>
        )}
      </div>

      <RoleBasedBottomNavigation />
    </div>
  );
};


