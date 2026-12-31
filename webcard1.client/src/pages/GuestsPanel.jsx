import { useCallback, useEffect, useState } from 'react';
import { api, toArabicNumber } from '../api';
import { Button } from '../components/ui/button';
import { Download, Eye, EyeOff } from 'lucide-react';

const formatTime = (iso) =>
  new Date(iso).toLocaleString('ar-JO-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function GuestsPanel({ token }) {
  const [rsvp, setRsvp] = useState(null);     // null = تحميل، false = مش مفعّلة
  const [wishes, setWishes] = useState(null);
  const [wishesHidden, setWishesHidden] = useState(false);   // كل التهاني مخفية عن الدعوة؟
  const [savingHidden, setSavingHidden] = useState(false);
  const [tab, setTab] = useState('guests');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);   // { kind: 'rsvp' | 'wish', item }
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    api.manageRsvps(token).then(setRsvp).catch(() => setRsvp(false));
    api.manageWishes(token).then(setWishes).catch(() => setWishes(false));
    api.wishSettings(token).then((s) => setWishesHidden(s.invitationWishesHidden)).catch(() => { });
  }, [token]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000); // تحديث كل دقيقة
    return () => clearInterval(timer);
  }, [load]);

  // ما في ولا ميزة → ما منعرض إشي
  if (rsvp === false && wishes === false) return null;
  if (rsvp === null && wishes === null) return null;

  const hasRsvp = !!rsvp;
  const hasWishes = !!wishes;
  const activeTab = hasRsvp && hasWishes ? tab : hasRsvp ? 'guests' : 'wishes';

  // الحذف بعد التأكيد من النافذة
  async function confirmDelete() {
    if (!confirm) return;
    setError('');
    setDeleting(true);
    try {
      if (confirm.kind === 'rsvp') await api.deleteRsvp(token, confirm.item.rsvpId);
      else await api.deleteWish(token, confirm.item.wishId);
      setConfirm(null);
      load();
    } catch (e) {
      setError(e.message);
      setConfirm(null);
    } finally {
      setDeleting(false);
    }
  }

  async function toggleAllHidden() {
    setError('');
    setSavingHidden(true);
    try {
      const s = await api.saveWishSettings(token, !wishesHidden);
      setWishesHidden(s.invitationWishesHidden);
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingHidden(false);
    }
  }

  async function toggleWish(w) {
    setError('');
    try {
      const u = await api.toggleWish(token, w.wishId);
      setWishes((list) => list.map((x) => (x.wishId === u.wishId ? u : x)));
    } catch (e) { setError(e.message); }
  }


  const shownRsvps = hasRsvp
    ? rsvp.rsvps.filter((r) => r.rsvpGuestName.includes(query.trim()))
    : [];

  return (
    <section className="box guests">
      {hasRsvp && hasWishes && (
        <div className="chips guests-tabs">
          <button type="button" className={activeTab === 'guests' ? 'chip active' : 'chip'} onClick={() => setTab('guests')}>
            👥 قائمة الحضور
          </button>
          <button type="button" className={activeTab === 'wishes' ? 'chip active' : 'chip'} onClick={() => setTab('wishes')}>
            💌 التهاني ({toArabicNumber(wishes.length)})
          </button>
        </div>
      )}

      {error && <p className="form-error">{error}</p>}

      {/* ===== قائمة الحضور ===== */}
      {activeTab === 'guests' && hasRsvp && (
        <>
          <div className="stats">
            <div className="stat big">
              <b>{toArabicNumber(rsvp.rsvpTotalGuests)}</b>
              <span>العدد المتوقع للحضور</span>
            </div>
            <div className="stat">
              <b>{toArabicNumber(rsvp.rsvpAttendingCount)}</b>
              <span>أكّدوا</span>
            </div>
            <div className="stat">
              <b>{toArabicNumber(rsvp.rsvpDeclinedCount)}</b>
              <span>اعتذروا</span>
            </div>
          </div>

          <div className="guests-tools">
            <input type="search" placeholder="🔍 ابحث بالاسم" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Button asChild variant="outline" size="sm"><a href={`/api/orders/${token}/rsvps.csv`} download><Download aria-hidden="true" /> تحميل Excel</a></Button>
          </div>

          {rsvp.rsvps.length === 0 && <p className="hint center">لسا ما حدا أكّد حضوره. شارك رابط الدعوة 🤍</p>}

          <div className="guest-list">
            {shownRsvps.map((r) => (
              <div key={r.rsvpId} className={r.rsvpIsAttending ? 'guest' : 'guest declined'}>
                <div className="g-main">
                  <b>{r.rsvpGuestName}</b>
                  <small>{formatTime(r.rsvpCreatedAt)}</small>
                </div>
                <span className="g-count">
                  {r.rsvpIsAttending ? `${toArabicNumber(r.rsvpGuestsCount)} 👤` : 'اعتذر'}
                </span>
                <button type="button" className="g-del" title="حذف" aria-label={`حذف ${r.rsvpGuestName}`}
                  onClick={() => setConfirm({ kind: 'rsvp', item: r })}>✕</button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ===== التهاني ===== */}
      {activeTab === 'wishes' && hasWishes && (
        <>
          {/* مفتاح عرض التهاني على الدعوة */}
          <div className="wish-switch">
            <div>
              <b>عرض التهاني على الدعوة</b>
              <small>
                {wishesHidden
                  ? 'مخفية: الضيوف بيكتبوا تهانيهم، وبتوصلك هون بس.'
                  : 'ظاهرة: الضيوف بيشوفوا تهاني بعض على الدعوة.'}
              </small>
            </div>
            <button type="button" role="switch" aria-checked={!wishesHidden}
              className={wishesHidden ? 'switch' : 'switch on'} disabled={savingHidden}
              onClick={toggleAllHidden}>
              <span />
            </button>
          </div>

          {wishes.length === 0 && <p className="hint center">لسا ما في تهاني 💌</p>}
          <div className="wish-list">
            {wishes.map((w) => (
              <div key={w.wishId} className={w.wishIsVisible || wishesHidden ? 'wish' : 'wish hidden-wish'}>
                <button type="button" className="w-del" title="حذف" aria-label={`حذف تهنئة ${w.wishGuestName}`}
                  onClick={() => setConfirm({ kind: 'wish', item: w })}>✕</button>
                <div className="w-head">
                  <b>{w.wishGuestName}</b>
                  <small>{formatTime(w.wishCreatedAt)}</small>
                </div>
                <p>{w.wishMessage}</p>
                {!wishesHidden && (
                  <div className="w-actions">
                    <Button type="button" variant="link" onClick={() => toggleWish(w)}>
                      {w.wishIsVisible ? <><EyeOff aria-hidden="true" /> إخفاء من الدعوة</> : <><Eye aria-hidden="true" /> إظهار بالدعوة</>}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
      {/* ===== نافذة تأكيد الحذف ===== */}
      {confirm && (
        <div className="cm-backdrop" onClick={() => !deleting && setConfirm(null)}>
          <div className="cm-box del-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {confirm.kind === 'rsvp' ? (
              <>
                <h3>بدك تحذف <b>{confirm.item.rsvpGuestName}</b>؟</h3>
                <p className="hint">
                  {confirm.item.rsvpIsAttending
                    ? `(${toArabicNumber(confirm.item.rsvpGuestsCount)} ${confirm.item.rsvpGuestsCount === 1 ? 'شخص' : 'أشخاص'}) وبينقص من العدد الكلي.`
                    : 'معتذر عن الحضور.'}
                </p>
              </>
            ) : (
              <>
                <h3>بدك تحذف تهنئة <b>{confirm.item.wishGuestName}</b>؟</h3>
                <p className="del-quote">{firstLine(confirm.item.wishMessage)}</p>
                <p className="hint">بتنحذف من صفحتك ومن الدعوة.</p>
              </>
            )}
            <div className="cm-btns">
              <Button type="button" variant="outline" disabled={deleting} onClick={() => setConfirm(null)}>
                إلغاء
              </Button>
              <Button type="button" variant="danger" disabled={deleting} onClick={confirmDelete}>
                {deleting ? 'جاري الحذف…' : 'احذف'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// أول سطر من التهنئة (عشان يتأكد إنها هي)
function firstLine(text) {
  const line = (text ?? '').split('\n')[0].trim();
  return line.length > 90 ? line.slice(0, 90) + '…' : line;
}