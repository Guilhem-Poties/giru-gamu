import { motion } from 'motion/react';
import { Check, Link as LinkIcon, Share2 } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { joinUrl, siteLabel } from '../lib/router';

/** White card with the big room code and a QR that opens the join screen. */
export function RoomCodeCard({ code }: { code: string }) {
  const { t } = useI18n();
  const url = joinUrl(code);
  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#00000000' } })
      .then(setSvg)
      .catch(() => setSvg(''));
  }, [url]);

  const canShare = typeof navigator.share === 'function';
  const share = async () => {
    if (canShare) {
      try {
        await navigator.share({ title: 'Giru Gamu', text: `${t('room.code')}: ${code}`, url });
        return;
      } catch {
        /* cancelled: fall back to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* no clipboard (http): nothing to do */
    }
  };

  return (
    <div className="room-code">
      <motion.div
        className="room-code__card"
        initial={{ rotate: -8, scale: 0.8, opacity: 0 }}
        animate={{ rotate: -1.5, scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      >
        <div className="room-code__text">
          <span className="room-code__label">{t('room.code')}</span>
          <motion.span key={code} className="room-code__code" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} aria-live="polite">
            {code}
          </motion.span>
        </div>
        <div className="room-code__qr" role="img" aria-label={url} dangerouslySetInnerHTML={{ __html: svg }} />
      </motion.div>
      <p className="room-code__hint">
        {t('room.scan')} <strong>{siteLabel()}</strong> {t('room.enterCode')}
      </p>
      <button type="button" className="chip-btn" onClick={share}>
        {copied ? <Check size={18} strokeWidth={2.6} /> : canShare ? <Share2 size={18} strokeWidth={2.6} /> : <LinkIcon size={18} strokeWidth={2.6} />}
        {copied ? t('common.copied') : canShare ? t('common.share') : t('common.copy')}
      </button>
    </div>
  );
}
